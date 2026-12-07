'use strict';

// Run against a trusted Atlas URL with Playwright and Chromium installed.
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
    const page = await browser.newPage({ locale: 'en-US', ignoreHTTPSErrors: process.env.ATLAS_TEST_PROXY_CA === '1' });
    const weights = new Set();
    page.on('response', response => {
      const bytes = Number(response.headers()['content-length']);
      if (response.ok() && [118308185, 59339331, 35759127].includes(bytes)) weights.add(bytes);
    });
    await page.addInitScript(() => localStorage.setItem('lang', 'en'));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('#grid article').first().waitFor();
    if (await page.locator('#atlas-nav-menu').count()) await page.locator('#atlas-nav-menu summary').click();
    await page.locator('#atlas-v6-localLab').click();
    const dialog = page.locator('dialog[open]');
    const task = dialog.getByLabel('Task', { exact: true });
    const result = dialog.locator('output');
    assert.equal(weights.size, 0);
    async function run(key, text, second) {
      await task.selectOption(key);
      await dialog.getByLabel('First text', { exact: true }).fill(text);
      if (second) await dialog.getByLabel('Second text', { exact: true }).fill(second);
      await dialog.getByRole('button', { name: 'Approve and run model' }).click();
      await dialog.getByText(/Run complete\.|Could not run the model/).waitFor({ timeout: 190000 });
      assert.match(await dialog.locator('[role=status]').textContent(), /Run complete/);
      const value = await result.textContent();
      assert.ok(value);
      return value;
    }
    const similarity = await run('similarity', 'build a website', 'إنشاء موقع إلكتروني');
    assert.ok(Number(similarity.split(': ').at(-1)) > .8);
    const passage = 'A new public library opened near the school. The library offers computer classes to residents. It has a reading room.';
    const summary = await run('summary', passage);
    assert.ok(passage.includes(summary) && summary.length < passage.length);
    const french = await run('translation', 'The library is open.');
    assert.match(french, /bibliothèque.*ouvert/i);
    assert.equal(await run('sentiment', 'The broken printer ruined my day.'), 'Negative');
    assert.equal(await run('sentiment', 'I love this library. It is my favorite place to read.'), 'Positive');
    const generated = await run('generation', 'Continue this sentence: The library has many');
    assert.ok(generated.length >= 5 && generated !== 'The model returned no text.');
    assert.deepEqual([...weights].sort((a, b) => a - b), [35759127, 59339331, 118308185]);
    await dialog.getByText('Model weights are cached in this browser.', {exact:true}).waitFor();
    await dialog.getByRole('button', { name: 'Remove cached model files' }).click();
    await dialog.getByText('Model weights are not fully cached.', {exact:true}).waitFor();
    await task.selectOption('similarity');
    await dialog.getByText('Model weights are cached in this browser.', {exact:true}).waitFor();
    console.log(JSON.stringify({ weights: [...weights], similarity, summary, french, sentiment: ['Negative','Positive'], generated }));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
