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
    const page = await browser.newPage({viewport:{width:390,height:850}, ignoreHTTPSErrors:process.env.ATLAS_TEST_PROXY_CA === '1'});
    await page.addInitScript(() => localStorage.setItem('lang', 'en'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, {waitUntil:'domcontentloaded'});
    await page.locator('#grid article').first().waitFor();
    const released = await (await page.request.get(new URL('tools.json',base).href)).json();
    assert.ok(released.length >= 417);
    assert.ok(released.filter(tool => tool.verification?.source && tool.verification.checked).length >= 415);
    const manifest = await (await page.request.get(new URL('assets/previews/manifest.json',base).href)).json();
    assert.ok(manifest.tools.length >= 29);
    assert.ok(Object.keys(manifest.logos).length >= 130);
    for (const id of manifest.tools) {
      const { name } = released.find(tool => tool.id === id);
      await page.locator('#search').fill(name);
      const card = page.locator('#grid article').filter({has:page.getByRole('heading',{name,exact:true})});
      const preview = card.locator('img.atlas-tool-preview');
      await preview.scrollIntoViewIfNeeded();
      await page.waitForFunction(id => Array.from(document.images).some(image =>
        image.src.includes('/previews/' + id + '.webp') && image.complete && image.naturalWidth === 1024 && image.naturalHeight === 576), id);
      const bounds = await preview.boundingBox();
      assert.ok(bounds.height > 100 && bounds.width <= 390, name);
      if (id === 'librechat') await page.waitForFunction(() => Array.from(document.images).some(image =>
        image.src.includes('/assets/logos/librechat.webp') && image.complete && image.naturalWidth === 128));
      if (process.env.ATLAS_CARD_ARTIFACTS) await card.screenshot({path:process.env.ATLAS_CARD_ARTIFACTS + '/' + id + '.png'});
      await card.getByRole('button',{name:/Details/}).click();
      const dialog = page.locator('dialog[open]');
      assert.equal(await dialog.getByRole('link',{name:'Preview source'}).getAttribute('href'), manifest.credits[id].source);
      await dialog.getByRole('button',{name:/Enlarge preview/}).click();
      assert.equal(await dialog.getByRole('button',{name:/Close enlarged preview/}).getAttribute('aria-pressed'),'true');
      await page.locator('#close').click();
    }
    await page.locator('#search').fill('EasyOCR');
    const easyocr = page.locator('#grid article').filter({has:page.getByRole('heading',{name:'EasyOCR',exact:true})});
    await easyocr.waitFor();
    assert.equal(await easyocr.locator('.logo img').count(),0);
    for (const lang of ['ar','en']) {
      const profile = new URL(lang + '/tools/easyocr/',base).href;
      const response = await page.goto(profile);
      assert.equal(response.status(),200);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.match(await page.locator('link[rel=canonical]').getAttribute('href'), new RegExp(lang+'/tools/easyocr/$'));
      assert.match(await page.locator('main a').filter({hasText:lang === 'ar' ? 'وثائق المشروع الرسمية' : 'Official project documentation'}).getAttribute('href'), /github\.com\/JaidedAI\/EasyOCR/);
    }
    const xml = await (await page.request.get(new URL('sitemap.xml',base).href)).text();
    assert.ok(xml.includes('/en/tools/easyocr/') && xml.includes('/ar/tools/easyocr/'));
    assert.deepEqual(errors,[]);
    console.log(released.length + ' catalog records, ' + manifest.tools.length + ' decoded interface previews, rights/zoom, correct icon fallback, bilingual profiles and sitemap passed.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
