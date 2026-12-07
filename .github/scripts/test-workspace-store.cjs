'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function main() {
  const base = process.env.ATLAS_URL || 'http://localhost:8080/';
  const options = {};
  if (process.env.ATLAS_CHROMIUM_MODULE) {
    const { default: packaged } = await import(process.env.ATLAS_CHROMIUM_MODULE);
    options.executablePath = await packaged.executablePath();
    options.args = packaged.args.filter(arg => !arg.startsWith('--disable-web-security'));
  }
  if (process.env.ATLAS_CHROMIUM_PROXY) options.proxy = { server: process.env.ATLAS_CHROMIUM_PROXY, bypass: 'localhost,127.0.0.1' };
  const browser = await chromium.launch(options);
  try {
    const context = await browser.newContext({viewport:{width:390,height:850}, ignoreHTTPSErrors:process.env.ATLAS_TEST_PROXY_CA === '1'});
    await context.addInitScript(origin => {
      if (location.origin !== origin) return;
      const key = 'atlas-workflow-projects-v1';
      localStorage.setItem('lang', 'en');
      if (!localStorage.getItem(key) && !localStorage.getItem(key + ':indexed')) {
        localStorage.setItem(key, JSON.stringify([{id:'legacy-plan',plan:{
          title:'Legacy brief',group:'Coursework',notes:'Original local note',
          steps:[
            {id:'outline',title:'Write outline',category:'Writing',status:'done'},
            {id:'review',title:'Review claims',category:'Research',status:'todo',dependsOn:'outline',due:'2026-12-30'}
          ]
        }}]));
      }
    }, new URL(base).origin);
    const errors = [];
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    const first = await context.newPage();
    const second = await context.newPage();
    async function open(page) {
      await page.goto(base, {waitUntil:'domcontentloaded'});
      await page.locator('#grid article').first().waitFor();
      await page.locator('#atlas-nav-menu summary').click();
      await page.locator('#atlas-workflows').click();
      const dialog = page.locator('dialog[open]');
      await dialog.getByRole('button',{name:'Open workflow builder'}).click();
      const projects = dialog.getByLabel('Saved workflows');
      await projects.locator('option[value="legacy-plan"]').waitFor({state:'attached'});
      await projects.selectOption('legacy-plan');
      return dialog;
    }
    const editor = await open(first);
    const staleEditor = await open(second);
    await editor.getByRole('button',{name:'Dependency map',exact:true}).click();
    const map = editor.getByRole('list',{name:'Dependency map'});
    const branch = map.locator('li').first();
    assert.match(await branch.getByRole('button',{name:'Write outline · Done'}).textContent(), /Write outline/);
    await branch.locator('ol').getByRole('button',{name:'Review claims · To do'}).click();
    assert.equal(await first.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Step name 2');
    assert.equal(await editor.getByLabel('Private notes').inputValue(),'Original local note');
    await editor.getByLabel('Workflow name').fill('Revised brief');
    await editor.getByLabel('Private notes').fill('New note saved in IndexedDB');
    await editor.getByRole('button',{name:'Save on this device'}).click();
    await editor.getByText('Workflow saved.',{exact:true}).waitFor();
    assert.equal(await first.evaluate(() => localStorage.getItem('atlas-workflow-projects-v1:indexed')),'1');
    assert.match(await first.evaluate(() => localStorage.getItem('atlas-workflow-projects-v1')), /Original local note/);
    await staleEditor.getByLabel('Private notes').fill('Stale tab overwrite');
    await staleEditor.getByRole('button',{name:'Save on this device'}).click();
    await staleEditor.getByText(/changed in another tab/).waitFor();
    assert.equal(await staleEditor.getByLabel('Private notes').inputValue(),'Stale tab overwrite');
    const reopened = await open(first);
    assert.equal(await reopened.getByLabel('Workflow name').inputValue(),'Revised brief');
    assert.equal(await reopened.getByLabel('Private notes').inputValue(),'New note saved in IndexedDB');
    await reopened.getByRole('button',{name:'Create share link'}).click();
    assert.doesNotMatch(decodeURIComponent(await reopened.getByLabel('Share workflow link').inputValue()), /note saved in IndexedDB/);

    if (process.argv.includes('--offline')) {
      await first.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout:15000});
      await context.setOffline(true);
      const offline = await open(first);
      assert.equal(await offline.getByLabel('Workflow name').inputValue(),'Revised brief');
      await offline.getByLabel('Private notes').fill('Edited offline');
      await offline.getByRole('button',{name:'Save on this device'}).click();
      await offline.getByText('Workflow saved.', {exact:true}).waitFor();
      await context.setOffline(false);
    }
    first.once('dialog', dialog => dialog.accept());
    const current = first.locator('dialog[open]');
    await current.getByRole('button',{name:'Delete saved workflow'}).click();
    await current.getByText('Workflow deleted.',{exact:true}).waitFor();
    assert.equal(await first.evaluate(() => localStorage.getItem('atlas-workflow-projects-v1')), '[]');
    assert.equal(await current.getByLabel('Saved workflows').locator('option[value="legacy-plan"]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Legacy project migration, dependency map navigation, persisted edits, stale-tab conflict, private share and deletion passed.' +
      (process.argv.includes('--offline') ? ' The workflow also loaded and saved while offline.' : ''));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
