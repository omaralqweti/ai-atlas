'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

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
      viewport: { width: 1280, height: 880 }, ignoreHTTPSErrors: process.env.ATLAS_TEST_PROXY_CA === '1'
    });
    await page.addInitScript(() => { if (!localStorage.getItem('lang')) localStorage.setItem('lang', 'en'); });
    if (!process.env.ATLAS_CHROMIUM_PROXY) await page.route('**/*', route =>
      route.request().url().startsWith(base) ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('#grid article').first().waitFor();
    await page.locator('.atlas-skip').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
    const menu = page.locator('#atlas-nav-menu summary');
    const motions = page.locator('#atlas-motion-menu summary');
    const dialog = page.locator('dialog[open]');
    await menu.click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    assert.equal(await menu.evaluate(node => node === document.activeElement && !node.parentElement.open), true);
    await motions.click();
    await page.getByRole('button', { name: 'Minimal Short interaction transitions' }).click();
    assert.equal(await page.locator('html').getAttribute('data-motion'), 'minimal');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'off');
    assert.ok(await page.locator('[data-motion-value="cinematic"]').isDisabled());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => document.documentElement.dataset.motion === 'minimal');
    await page.keyboard.press('Control+k');
    await dialog.getByRole('heading', { name: 'Atlas Command Center' }).waitFor();
    await page.locator('#close').click();
    async function open(selector) {
      await menu.click();
      await page.locator(selector).click();
      assert.equal(await menu.evaluate(node => !node.parentElement.open), true);
    }
    await open('#atlas-academy');
    const picker = dialog.getByLabel('Learning track');
    await picker.selectOption('research');
    assert.equal(await picker.locator('option').count(), 12);
    await dialog.getByRole('checkbox').first().check();
    await dialog.getByRole('radio').nth(1).check();
    await dialog.getByRole('button', { name: 'Check answer' }).click();
    await dialog.getByText(/Try again/).waitFor();
    await dialog.getByRole('radio').first().check();
    await dialog.getByRole('button', { name: 'Check answer' }).click();
    await dialog.getByText('Progress · 2/4').waitFor();
    await page.locator('#close').click();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#grid article').first().waitFor();
    await open('#atlas-academy');
    await picker.selectOption('research');
    assert.ok(await dialog.getByRole('checkbox').first().isChecked());
    await dialog.getByText('Quiz passed.').waitFor();
    await dialog.getByRole('button', { name: 'Open lesson steps in Workflow Builder' }).click();
    assert.match(await dialog.getByLabel('Step name 1').inputValue(), /narrow question/);
    await page.locator('#close').click();

    await open('#atlas-prompts');
    await dialog.getByText('102 matching templates').waitFor();
    await dialog.getByRole('searchbox', { name: 'Search prompts' }).fill('Plan local inference consent');
    await dialog.getByRole('button', { name: /Plan local inference consent/ }).click();
    const editor = dialog.getByLabel('Plan local inference consent', {exact:true});
    const original = await editor.inputValue();
    await editor.fill(original + '\nCustomize the confirmation.');
    await dialog.getByLabel('model', {exact:true}).fill('Whisper');
    await dialog.getByRole('button', { name: 'Fill fields in prompt' }).click();
    assert.match(await editor.inputValue(), /Whisper/i);
    assert.match(await editor.inputValue(), /Customize the confirmation/);
    await dialog.getByRole('button', { name: 'Save this version' }).click();
    await editor.fill('Revised instruction for a second version.');
    await dialog.getByRole('button', { name: 'Save this version' }).click();
    await dialog.getByLabel('Prompt version to compare').selectOption('1');
    assert.match(await dialog.getByLabel('Other prompt version').inputValue(), /Whisper/);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Export text' }).click()
    ]);
    assert.equal(download.suggestedFilename(), 'atlas-prompt.txt');
    assert.equal(await fs.readFile(await download.path(), 'utf8'), 'Revised instruction for a second version.');
    await page.locator('#close').click();
    await page.setViewportSize({width:390, height:850});
    await page.locator('#theme').click();
    assert.ok(await page.locator('body').evaluate(node => node.classList.contains('light')));
    await page.locator('#lang').click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    await page.setViewportSize({width:320,height:700});
    await open('#atlas-academy');
    await dialog.getByRole('combobox', { name: 'مسار التعلم' }).selectOption('research');
    await dialog.getByText('تم اجتياز الاختبار القصير.').waitFor();
    await page.locator('#close').click();
    await menu.click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
    console.log('12 courses, bilingual progress and workflow handoff, 102 prompts, editing/versions/export, menus, keyboard, motion, theme and 320px RTL passed.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
