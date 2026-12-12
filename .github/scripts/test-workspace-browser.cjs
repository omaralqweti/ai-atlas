'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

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
    const touchReorder = process.argv.includes('--touch');
    const page = await browser.newPage({
      viewport: touchReorder ? {width:390,height:650} : {width:1280,height:880},
      hasTouch: touchReorder, isMobile: touchReorder, ignoreHTTPSErrors: process.env.ATLAS_TEST_PROXY_CA === '1'
    });
    await page.addInitScript(() => localStorage.setItem('lang','en'));
    if (!process.env.ATLAS_CHROMIUM_PROXY) await page.route('**/*', route =>
      route.request().url().startsWith(base) ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base,{waitUntil:'domcontentloaded'});
    await page.locator('#grid article').first().waitFor();
    if (await page.locator('#atlas-nav-menu').count()) await page.locator('#atlas-nav-menu summary').click();
    await page.locator('#atlas-workflows').click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByRole('button',{name:'Open workflow builder'}).click();
    await dialog.getByRole('button',{name:'Educational video template'}).click();
    const handle = dialog.locator('.workflow-drag-handle').first();
    const rows = dialog.locator('.flow-steps > li');
    if (touchReorder) {
      await handle.evaluate(node => node.scrollIntoView({block:'center'}));
      const start = await handle.boundingBox();
      const box = await dialog.boundingBox();
      const x = start.x + start.width / 2;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x, y:start.y + start.height / 2}]});
      await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x, y:box.y + box.height - 22}]});
      await page.waitForFunction(() => document.querySelector('.flow-steps li:nth-child(2)').hasAttribute('data-workflow-drop'));
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      await cdp.detach();
    } else {
      await rows.first().evaluate(row => row.scrollIntoView({ block:'start' }));
      const a = await handle.boundingBox();
      const b = await rows.nth(1).boundingBox();
      assert.ok(a && b && b.y < 850, 'Reorder target is visible in the modal');
      await page.mouse.move(a.x+a.width/2, a.y+a.height/2);
      await page.mouse.down();
      await page.mouse.move(b.x+35, b.y+18, {steps:15});
      await page.mouse.up();
    }
    assert.equal(await dialog.getByLabel('Step name 1').inputValue(), 'Write the script');
    await dialog.getByLabel('Prerequisite for step 1').selectOption('template-step-1');
    await dialog.getByLabel('Prerequisite for step 2').selectOption('template-step-2');
    assert.equal(await dialog.getByLabel('Prerequisite for step 2').inputValue(), '');
    await dialog.getByLabel('Step due date 1').fill('2026-12-30');
    await dialog.getByLabel('Step due date 2').fill('2026-12-24');
    await dialog.getByRole('button',{name:'Timeline'}).click();
    assert.deepEqual(await dialog.locator('time').allTextContents(), ['2026-12-24','2026-12-30']);
    const report = dialog.locator('.workflow-report');
    assert.match(await report.innerText(), /Blocked 1 · Next available step — Research sources/);
    await dialog.getByRole('button',{name:'Task board'}).click();
    await dialog.getByLabel('Status for Write the script').selectOption('doing');
    assert.equal(await dialog.getByLabel('Status for Write the script').inputValue(), 'todo');
    await dialog.getByLabel('Status for Research sources').selectOption('done');
    assert.match(await report.innerText(), /Blocked 0 · Next available step — Write the script/);
    await dialog.getByLabel('Status for Write the script').selectOption('doing');
    assert.equal(await dialog.getByLabel('Status for Write the script').inputValue(), 'doing');

    await page.setViewportSize({width:390,height:850});
    await dialog.getByPlaceholder('Private notes').fill('Local private project note');
    await dialog.getByRole('button',{name:'Save on this device'}).click();
    await dialog.getByText('Workflow saved.',{exact:true}).waitFor();
    await dialog.getByRole('button',{name:'Create share link'}).click();
    const address = await dialog.getByLabel('Share workflow link').inputValue();
    assert.ok(!decodeURIComponent(address).includes('Local private project note'));
    await page.locator('#close').click();

    if (await page.locator('#atlas-nav-menu').count()) await page.locator('#atlas-nav-menu summary').click();
    await page.locator('#atlas-v6-universe').click();
    await dialog.getByRole('button',{name:'3D',exact:true}).click();
    assert.equal(await dialog.getByRole('button',{name:'3D',exact:true}).getAttribute('aria-pressed'),'true');
    const map = dialog.locator('canvas');
    await map.scrollIntoViewIfNeeded();
    const before = await map.evaluate(canvas => canvas.toDataURL());
    const box = await map.boundingBox();
    const cdp = await page.context().newCDPSession(page);
    const touch = x => [{x:box.x+x,y:box.y+box.height/2}];
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touch(35)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touch(95)});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
    assert.notEqual(await map.evaluate(canvas => canvas.toDataURL()), before);
    await dialog.getByLabel('Category galaxy').selectOption('Chat');
    await dialog.getByLabel('Search the map').fill('Ollama');
    await dialog.getByRole('button',{name:'Ollama',exact:true}).click();
    assert.match(await dialog.getByRole('link',{name:'Tool profile ↗'}).getAttribute('href'), /en\/tools\/ollama\//);
    await dialog.getByRole('button',{name:'Next stop'}).press('Enter');
    assert.match(await dialog.locator('output').textContent(), /1\/1/);
    await dialog.getByLabel('Search the map').fill('');
    await dialog.getByLabel('Category galaxy').selectOption('');
    await dialog.getByRole('button',{name:'Play tour'}).click();
    await page.waitForFunction(() => document.querySelector('dialog output').textContent.startsWith('Stop 2/'));
    await dialog.getByRole('button',{name:'Pause tour'}).click();
    await dialog.getByLabel('Search the map').fill('no-atlas-tool-matches-this');
    await dialog.getByRole('button',{name:'Next stop'}).click();
    assert.equal(await dialog.locator('output').textContent(), 'No matching stops.');
    assert.deepEqual(errors, []);
    console.log((touchReorder ? 'Touch' : 'Mouse') + ' reorder, dependency cycle/block, Kanban/Timeline, private-share exclusion and 3D text selection passed.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
