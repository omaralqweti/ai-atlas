'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
  const base = process.env.ATLAS_URL || 'http://localhost:8080/';
  const options = {};
  if (process.env.ATLAS_CHROMIUM_MODULE) {
    const { default: packaged } = await import(process.env.ATLAS_CHROMIUM_MODULE);
    options.executablePath = await packaged.executablePath();
    options.args = packaged.args;
  }
  const browser = await chromium.launch(options);
  try {
    for (const lang of ['ar', 'en']) {
      const page = await browser.newPage();
      await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      await page.addInitScript(value => localStorage.setItem('lang', value), lang);
      await page.goto(base);
      await page.locator('#atlas-nav-menu summary').click();
      await page.locator('#atlas-workflows').click();
      const dialog = page.locator('dialog[open]');
      const picker = dialog.getByRole('combobox');
      await picker.locator('option').nth(49).waitFor({state:'attached'});
      const ids = await picker.locator('option').evaluateAll(options => options.map(option => option.value));
      assert.ok(new Set(ids).size >= 50);
      for (const id of ids) {
        await picker.selectOption(id);
        const headings = await dialog.locator('.profile-section h3').allTextContents();
        assert.ok(headings.length >= 3);
        assert.equal(new Set(headings).size, headings.length);
        const first = dialog.getByRole('checkbox').first();
        await first.check();
        const firstStep = headings[0].replace(/^1\. /, '');
        await dialog.getByRole('button', {name:lang === 'ar' ? 'استخدم المسار في مشروع' : 'Use workflow in a project'}).click();
        assert.equal(await dialog.locator('.flow-steps li input:not([type])').first().inputValue(), firstStep);
        assert.equal(await dialog.locator('.flow-steps li input[type=checkbox]').first().isChecked(), true);
        await page.locator('#close').click();
        if (!await page.locator('#atlas-workflows').isVisible()) await page.locator('#atlas-nav-menu summary').click();
        await page.locator('#atlas-workflows').click();
        await picker.selectOption(id);
        assert.equal(await dialog.getByRole('checkbox').first().isChecked(), true);
      }
      console.log(ids.length + ' workflows selected, imported and reopened in ' + lang);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
