'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');

async function main() {
  const options = {};
  if (process.env.ATLAS_CHROMIUM_MODULE) {
    const { default: packaged } = await import(process.env.ATLAS_CHROMIUM_MODULE);
    options.executablePath = await packaged.executablePath();
    options.args = packaged.args.filter(arg => !arg.startsWith('--disable-web-security'));
  }
  if (process.env.ATLAS_CHROMIUM_PROXY) options.proxy = { server: process.env.ATLAS_CHROMIUM_PROXY, bypass: 'localhost,127.0.0.1' };
  const browser = await chromium.launch(options);
  try {
    const base = process.env.ATLAS_URL || 'http://localhost:8080/';
    const page = await browser.newPage({
      viewport: {width:390,height:850}, serviceWorkers:'block',
      ignoreHTTPSErrors: process.env.ATLAS_TEST_PROXY_CA === '1'
    });
    await page.addInitScript(() => localStorage.setItem('lang','en'));
    if (!process.env.ATLAS_CHROMIUM_PROXY) await page.route('**/*', route =>
      route.request().url().startsWith(base) ? route.continue() : route.abort());
    let workers = 0;
    page.on('worker', () => workers++);
    await page.goto(base, {waitUntil:'domcontentloaded'});
    await page.locator('#grid article').first().waitFor();
    const query = 'Find a free chat assistant that supports Arabic on iPhone';
    await page.locator('#search').fill(query);
    await page.locator('#grid h3').filter({hasText:'ChatGPT'}).waitFor();
    assert.deepEqual(await page.locator('#grid h3').allTextContents(), ['ChatGPT']);
    await page.locator('#recommend').click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByLabel('Task you want to complete').fill(query);
    await dialog.getByRole('button', {name:'Find matches'}).click();
    await dialog.getByRole('heading',{name:'ChatGPT',exact:true}).waitFor();
    assert.ok((await dialog.textContent()).includes('Platform: matches'));
    await page.locator('#close').click();
    await page.locator('#atlas-v6-agent').click();
    await dialog.getByLabel('What do you want to do?').fill(query);
    await dialog.getByRole('button',{name:'Analyze request'}).click();
    await dialog.getByRole('button',{name:'ChatGPT',exact:true}).waitFor();
    const history = dialog.locator('details');
    await history.locator('summary').click();
    assert.equal(await history.locator('li').count(), 0);
    await history.getByRole('checkbox').check();
    const input = dialog.getByLabel('What do you want to do?');
    await input.fill('Compare Gemini and ChatGPT');
    const analyze = dialog.getByRole('button', {name:'Analyze request'});
    await analyze.click();
    await analyze.click();
    assert.equal(await history.locator('li').count(), 1);
    const downloading = page.waitForEvent('download');
    await history.getByRole('button', {name:'Export history'}).click();
    const content = readFileSync(await (await downloading).path());
    assert.deepEqual(JSON.parse(content), ['Compare Gemini and ChatGPT']);
    page.once('dialog', prompt => prompt.accept());
    await history.getByRole('button', {name:'Clear history'}).click();
    assert.equal(await history.locator('li').count(), 0);
    const file = history.getByLabel('Import request history');
    await file.setInputFiles({name:'invalid.json', mimeType:'application/json', buffer:Buffer.from('[null]')});
    await history.getByText('Invalid request history file.').waitFor();
    await file.setInputFiles({name:'saved.json', mimeType:'application/json', buffer:content});
    await history.locator('li button').click();
    assert.equal(await input.inputValue(), 'Compare Gemini and ChatGPT');
    assert.equal(await dialog.getByRole('button', {name:'Open comparison'}).count(), 0);
    await page.locator('#close').click();
    await page.locator('#lang').click();
    await page.locator('#search').fill('أبي فيديو من صورة بدون ما أدفع');
    await page.locator('#grid h3').filter({hasText:'Runway'}).waitFor();
    assert.equal(workers, 0, 'No heavy model before explicit consent');

    const cases = readFileSync(path.join(__dirname,'fixtures/semantic-v4.2.tsv'), 'utf8').trim().split('\n')
      .map(line => line.split('\t'));
    const diagnostic = await page.evaluate(rows => rows.map(([group, goal, query]) => {
      const top = rankAdvisor(query, '', false).map(({tool}) => tool.category);
      return {group, first:top[0] === goal, top5:top.includes(goal)};
    }), cases);
    const metrics = diagnostic.reduce((summary, row) => {
      const bucket = summary[row.group] ??= {n:0, top1:0, top5:0};
      bucket.n++;
      bucket.top1 += +row.first;
      bucket.top5 += +row.top5;
      return summary;
    },{});
    console.log(JSON.stringify(metrics));
    assert.ok(diagnostic.filter(row => row.top5).length >= 47, 'Keep the expected category in the top five for at least 47 queries');
    const extra = await page.evaluate(() => [
      rankAdvisor('prototype a website in the browser', '', false).map(row => row.tool.id),
      rankAdvisor('أريد تعليق صوتي لمقطع قصير', '', false)[0]?.tool.category,
      rankAdvisor('لخص المستند', '', false)[0]?.tool.category
    ]);
    assert.ok(extra[0].includes('replit'));
    assert.deepEqual(extra.slice(1), ['Audio', 'Chat']);
    if (process.env.ATLAS_TEST_SEMANTIC === '1') {
      const worker = page.waitForEvent('worker');
      await page.locator('#atlas-semantic-toggle').click();
      await worker;
      await page.waitForFunction(() => tools.some(tool => Number.isFinite(semanticValue(tool, $('search').value.trim()))), undefined, { timeout:150000 });
      console.log('Browser downloaded and ran the shared semantic worker after explicit consent.');
    }
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
