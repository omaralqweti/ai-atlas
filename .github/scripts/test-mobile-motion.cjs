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
    const page = await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(6500);
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.locator('#grid article').first().waitFor();
    const state = () => page.evaluate(() => ({
      mode:document.documentElement.dataset.motion,
      canvas:getComputedStyle(document.querySelector('.atlas-starfield')).display,
      stars:getComputedStyle(document.querySelector('.atlas-stars'),'::before').animationName,
      overflow:document.documentElement.scrollWidth > innerWidth
    }));
    const choose = async mode => {
      await page.locator('#atlas-motion-menu summary').click();
      await page.locator('[data-motion-value="'+mode+'"]').click();
      assert.equal((await state()).mode,mode);
      assert.equal(await page.locator('#atlas-motion-menu').evaluate(node => node.open),false);
    };
    await page.waitForSelector('.atlas-hero[data-visible]');
    assert.deepEqual(await state(),{mode:'balanced',canvas:'none',stars:'atlas-drift',overflow:false});
    await choose('cinematic');
    await page.waitForFunction(() => document.querySelector('.atlas-starfield').width > 300);
    assert.equal((await state()).canvas,'block');
    await choose('off');
    assert.equal((await state()).stars,'none');
    await choose('minimal');
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'minimal');
    await choose('balanced');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'off');
    assert.equal((await state()).stars,'none');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'balanced');
    await page.locator('#search').fill('Argilla');
    await page.locator('#grid article').filter({hasText:'Argilla'}).first().waitFor();
    const menu = page.locator('#atlas-nav-menu');
    await menu.locator('summary').click();
    await page.keyboard.press('Escape');
    assert.equal(await menu.evaluate(node => node.open),false);
    assert.ok(await menu.locator('summary').evaluate(node => node === document.activeElement));
    await menu.locator('summary').click();
    await page.locator('#search').focus();
    assert.equal(await menu.evaluate(node => node.open),false);
    await page.locator('#lang').click();
    await page.getByRole('button',{name:'Toggle theme'}).waitFor();
    assert.equal(await page.locator('.hero-graphic img').getAttribute('alt'),'Atlas wordmark among the stars');
    await page.locator('#search').fill('EasyOCR');
    const badge = page.locator('#grid article').filter({hasText:'EasyOCR'}).first().locator('.logo');
    assert.equal(await badge.textContent(),'E');
    await page.locator('#lang').click();
    await page.getByRole('button',{name:'تبديل المظهر'}).waitFor();
    assert.deepEqual(errors,[]);
    console.log('Mobile stars, cinematic canvas, menu, persistence, reduced motion and search passed.');
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error);process.exitCode = 1;});
