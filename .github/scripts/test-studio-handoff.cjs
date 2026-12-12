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
      await page.context().addInitScript(value => {
        localStorage.setItem('lang', value);
        localStorage.setItem('atlas-studio-language', value);
      }, lang);
      await page.goto(base);
      await page.locator('#atlas-nav-menu summary').click();
      await page.locator('#atlas-workflows').click();
      const dialog = page.locator('dialog[open]');
      const picker = dialog.getByRole('combobox');
      await picker.locator('option').nth(49).waitFor({state:'attached'});
      const ids = await picker.locator('option').evaluateAll(options => options.map(option => option.value));
      assert.ok(new Set(ids).size >= 50);
      for (const id of ids.slice(0,1)) {
        await picker.selectOption(id);
        const headings = await dialog.locator('.profile-section h3').allTextContents();
        assert.ok(headings.length >= 3);
        assert.equal(new Set(headings).size, headings.length);
        const first = dialog.getByRole('checkbox').first();
        await first.check();
        const firstStep = headings[0].replace(/^1\. /, '');
        await dialog.getByRole('button', {name:lang === 'ar' ? 'استخدم المسار في مشروع' : 'Use workflow in a project'}).click();
        assert.equal(await dialog.locator('.flow-steps li input:not([type])').first().inputValue(), firstStep);
        await dialog.locator('textarea[maxlength="4000"]').fill('private-note');
        await page.evaluate(() => localStorage.setItem('atlas-studio-inbox-v1', 'untouched'));
        const popup = page.context().waitForEvent('page');
        await dialog.getByRole('button', {name:lang === 'ar' ? 'نسخ إلى الاستوديو' : 'Copy to Studio'}).click();
        const studio = await popup;
        studio.setDefaultTimeout(6000);
        const panel = studio.locator('#advisor-inbox');
        await panel.waitFor();
        assert.equal(await panel.locator('li').first().textContent(), firstStep);
        const key = 'atlas-workflow-inbox-v1';
        const copy = await studio.evaluate(k => localStorage.getItem(k), key);
        assert.ok(!copy.includes('private-note'));
        assert.equal(await studio.evaluate(() => window.opener), null);
        await studio.evaluate(k => localStorage.removeItem(k), key);
        await panel.locator('button').click();
        assert.equal(await studio.evaluate(() => localStorage.getItem('atlas-studio-v1')), null);
        await studio.evaluate(([k,v]) => localStorage.setItem(k,v), [key,copy]);
        await panel.locator('button').click();
        const project = await studio.evaluate(() => JSON.parse(localStorage.getItem('atlas-studio-v1')).at(-1));
        assert.deepEqual(project.done, JSON.parse(copy).steps.map(step => step.done));
        assert.equal(project.done[0], true);
        assert.equal(await studio.evaluate(k => localStorage.getItem(k), key), null);
        assert.equal(await studio.evaluate(() => localStorage.getItem('atlas-studio-inbox-v1')), 'untouched');
        const collection = studio.locator('#prompt-collection');
        await collection.selectOption(project.id);
        await studio.locator('#prompt').fill('Plan the next milestone');
        const save = studio.getByRole('button', {name: lang === 'ar' ? 'احفظ البرومبت محليًا' : 'Save prompt locally'});
        await save.click();
        await save.click();
        const rows = studio.locator('.studio-prompt-saved .bar');
        assert.equal(await rows.count(), 1);
        await collection.selectOption('');
        await studio.locator('#prompt').fill('Independent note');
        await save.click();
        assert.equal(await rows.count(), 2);
        await studio.reload();
        await collection.selectOption(project.id);
        assert.equal(await rows.count(), 1);
        await rows.locator('button').first().click();
        assert.equal(await studio.locator('#prompt').inputValue(), 'Plan the next milestone');
        await rows.locator('button').last().click();
        await collection.selectOption('');
        assert.equal(await rows.count(), 1);
        await studio.close();
        console.log(lang, 'Studio handoff passed');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
