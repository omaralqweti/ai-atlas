'use strict';
// Read-only maintenance. Nothing below writes to the published asset tree.
const fs = require('node:fs/promises');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFile} = require('node:child_process');
const run = require('node:util').promisify(execFile);
const {audit, capture, normalize, remember} = require('./capture-previews.cjs');
const manifest = require('../../assets/previews/manifest.json');
const tools = require('../../tools.json');
const sources = require('../visual-sources.json');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const pinned = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\/([a-f\d]{40})\/(.+)$/;
const week = Math.floor(Date.now()/604800000);

function batch(items, offset) {
  if (!items.length) return [];
  return Array.from({length:Math.min(5,items.length)}, (_,i) => items[(offset*5+i)%items.length]);
}

async function download(url) {
  // No redirect following or credential forwarding. Retry only transient failures.
  const {stdout} = await run('curl', ['-q','--silent','--show-error','--fail','--proto','=https',
    '--max-time','15','--retry','1','--retry-max-time','30','--max-filesize','12582912',url],
    {encoding:'buffer',maxBuffer:12582912, timeout:35000});
  return stdout;
}

async function checkSource(rule, usePin) {
  const match = rule.source.match(pinned);
  if (!match) throw new Error('Needs a pinned publisher source');
  const [, repo, revision, file] = match;
  const host = rule.lfs ? 'media.githubusercontent.com/media' : 'raw.githubusercontent.com';
  const url = ref => 'https://' + host + '/' + repo + '/' + ref + '/' + file;
  const bytes = await download(url(usePin ? revision : 'HEAD'));
  const original = rule.sha256 || hash(await download(url(revision)));
  if (usePin && hash(bytes) !== original) throw new Error('Pinned source hash changed');
  return {bytes, changed:hash(bytes)!==original, url:url(usePin ? revision : 'HEAD')};
}

async function main() {
  const out = await fs.mkdtemp(path.join(tmpdir(),'atlas-visual-review-'));
  if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT,'folder='+out+'\n');
  console.log('Review directory:',out);
  const rows = new Map(), seen = new Map(), queue = [];
  for (const {id,name} of tools) {
    const credit = manifest.credits[id], rule = sources[id];
    const row = {
      id, name, preview:credit ? 'published' : 'missing',
      logo:manifest.logos[id] || null,
      reason:credit ? 'publisher review required for replacement' : 'no approved reusable interface source',
      logoStatus:manifest.localLogos[id] || manifest.vectorLogos[id] ? 'local' :
        manifest.logos[id] ? 'publisher link' : 'no reviewed publisher icon'
    };
    rows.set(id,row);
    if (credit) {
      try {
        const bytes = await fs.readFile(path.join(__dirname,'../../assets/previews',id+'.webp'));
        if (hash(bytes)!==credit.sha256) throw new Error('checksum mismatch');
        await remember(seen,id,bytes);
      } catch (error) { row.preview='damaged'; row.reason=error.message; }
    }
    if (rule || pinned.test(credit?.source)) {
      if (row.preview !== 'damaged') row.reason='queued for rotating review';
      queue.push(id);
    }
  }
  const selected = process.argv.includes('--pilot') ? Object.keys(sources).slice(0,5) : batch(queue,week);
  for (const id of selected) {
    if (!rows.has(id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Unknown source ID');
  }
  let browser;
  try {
    for (const id of selected) {
      const row = rows.get(id), credit = manifest.credits[id];
      const rule = sources[id] || credit;
      const usePin = process.argv.includes('--pilot') || row.preview !== 'published';
      try {
        let bytes;
        if (rule.page) {
          if (!rule.permission || !rule.selector || !rule.page.startsWith('https://')) throw new Error('missing capture permission or UI selector');
          browser ||= await require('playwright').chromium.launch();
          try { bytes = await capture(browser,rule); }
          catch (error) {
            if (error.name !== 'TimeoutError') throw error;
            bytes = await capture(browser,rule);
          }
        } else {
          const source = await checkSource(rule,usePin);
          row.checkedUrl = source.url;
          if (!usePin && !source.changed) { row.reason='upstream image unchanged'; continue; }
          bytes = source.bytes;
        }
        const webp = await normalize(bytes);
        await remember(seen,id,webp);
        row.inputSha256 = hash(bytes);
        row.candidateSha256 = hash(webp);
        row.reason = credit?.sha256 === row.candidateSha256 ? 'reproduced approved file' :
          'candidate only: check interface, personal data, license and attribution';
        await fs.writeFile(path.join(out,id+'.webp'),webp);
      } catch (error) {
        row.reason = 'review failed: '+ error.message.slice(0,300);
        if (process.argv.includes('--pilot')) process.exitCode = 1;
      }
      console.log(id,row.reason);
    }
  } finally { await browser?.close(); }
  const report = [...rows.values()];
  if (!process.argv.includes('--pilot')) {
    const remote = report.filter(row=>row.logoStatus==='publisher link');
    for (const row of batch(remote,week)) {
      try {
        const url = new URL(row.logo);
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('invalid logo URL');
        const data = await download(url.href);
        // Sharp has no ICO decoder. Check the ICO directory before browser review.
        const ico = data.length>22 && data.readUInt32LE(0)===65536 && data.readUInt16LE(4)>0 &&
          data.readUInt32LE(18)+data.readUInt32LE(14)<=data.length;
        if (!ico) await require('sharp')(data,{limitInputPixels:16000000}).resize(32,32).png().toBuffer();
        row.logoStatus = ico ? 'ICO header checked' : 'publisher file decoded';
      } catch { row.logoStatus = 'link or image unavailable, review publisher source'; }
    }
  }
  await fs.writeFile(path.join(out,'inventory.json'),JSON.stringify(report,null,2)+'\n');
  const summary = [
    '## Visual inventory', report.length + ' tools reviewed. ' + selected.length + ' upstream checks selected.',
    report.filter(r=>r.preview!=='published').length + ' missing or damaged previews.',
    report.filter(r=>!r.logo).length + ' missing reviewed logos.',
    'See inventory.json for individual reasons. Candidates require human approval.'
  ].join('\n\n');
  if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,summary+'\n');
  console.log(summary);
  await audit();
}
module.exports = {batch};
if (require.main === module) main().catch(error=>{console.error(error);process.exitCode=1;});
