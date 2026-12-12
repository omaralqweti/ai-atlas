'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const {normalize, remember, capture} = require('./capture-previews.cjs');
const {batch} = require('./review-visuals.cjs');
const {chromium} = require('playwright');

async function main() {
  const ids = Array.from({length:26},(_,i)=>i);
  assert.equal(new Set(ids.flatMap(i=>batch(ids,i))).size,26);
  assert.equal(batch(ids,0).length,5);
  const bytes = await fs.readFile('assets/previews/streamlit.webp');
  await assert.rejects(normalize(await sharp(bytes).resize(320).png().toBuffer()), /resolution/);
  await assert.rejects(normalize(await sharp(bytes).blur(40).png().toBuffer()), /crisp|uniform|blank/);
  await assert.rejects(normalize(await sharp({create:{width:1024,height:576,channels:3,background:'#fff'}}).png().toBuffer()), /uniform/);
  await assert.rejects(normalize(Buffer.from('Not an image')), /unreadable/);
  const seen = new Map();
  await remember(seen,'streamlit',bytes);
  await assert.rejects(remember(seen,'copy',await sharp(bytes).png().toBuffer()), /duplicates/);
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
  try {
    const url = 'https://fixture.invalid/';
    // Exercise the capture path on isolated markup. Never publish test screenshots.
    const fixture = (title,extra='') => ({
      async newPage(options) {
        const page = await browser.newPage(options);
        await page.route(url,r=>r.fulfill({contentType:'text/html',body:
          '<title>'+title+'</title><main style="width:1050px;height:600px">'+extra+
          '<button>Compare</button><input placeholder="Search tools">'+
          '<p>AI Atlas test workspace. Choose a category and compare features before building a workflow.</p>'+
          '<img src="data:image/webp;base64,'+bytes.toString('base64')+'"></main>'}));
        return page;
      }
    });
    const rule = {page:url, selector:'main'};
    const image = await normalize(await capture(fixture('Workspace'),rule));
    const {width,height} = await sharp(image).metadata();
    assert.deepEqual([width,height],[1024,576]);
    for (const test of [fixture('403 Access denied'),fixture('Workspace','<input type="password">'),fixture('Workspace','Verify you are human')]) {
      await assert.rejects(capture(test,rule), /login, error/);
    }
    console.log('Batch rotation, image gates, isolated capture, error, password and challenge rejection passed');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
