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
    const media = process.argv.includes('--media');
    const weights = new Set();
    const uploads = [];
    const sizes = media ? [11770741, 10124913, 30727382] : [118308185, 59339331, 35759127];
    page.context().on('request', request => {
      if (/(huggingface\.co|hf\.co|cdn\.jsdelivr\.net)\//.test(request.url()) &&
          (request.postData() || request.method() === 'POST')) uploads.push(request.url());
    });
    page.on('response', response => {
      const bytes = Number(response.headers()['content-length']);
      if (response.ok() && sizes.includes(bytes)) weights.add(bytes);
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
    async function finished() {
      await dialog.getByText(/Run complete\.|Could not run the model/).waitFor({ timeout: 190000 });
      assert.ok(await dialog.getByText('Run complete.', {exact:true}).isVisible());
      const value = await result.textContent();
      assert.ok(value);
      return value;
    }
    if (media) {
      const { ATLAS_LAB_IMAGE_FIXTURE, ATLAS_LAB_AUDIO_FIXTURE } = process.env;
      assert.ok(ATLAS_LAB_IMAGE_FIXTURE && ATLAS_LAB_AUDIO_FIXTURE, 'Provide the documented image and audio fixtures');
      await task.selectOption('image');
      await dialog.getByRole('button', {name:'Check compatibility and storage'}).click();
      await dialog.getByText(/Required browser features are available/).waitFor();
      const input = dialog.getByLabel('Local file', {exact:true});
      await input.setInputFiles(ATLAS_LAB_IMAGE_FIXTURE);
      await dialog.getByRole('button', { name: 'Approve and run model' }).click();
      const image = await finished();
      assert.match(image.split('\n')[0], /tiger/i);
      await dialog.getByText('Model weights are cached in this browser.', {exact:true}).waitFor();
      await task.selectOption('speech');
      await input.setInputFiles(ATLAS_LAB_AUDIO_FIXTURE);
      await dialog.getByRole('button', { name: 'Approve and run model' }).click();
      const speech = await finished();
      assert.match(speech, /public library opens at (nine|9) in the morning/i);
      await dialog.getByText('Model weights are cached in this browser.', {exact:true}).waitFor();
      assert.deepEqual([...weights].sort((a,b) => a-b), sizes.sort((a,b) => a-b));
      assert.deepEqual(uploads, []);
      await dialog.getByRole('button', { name: 'Remove cached model files' }).click();
      await dialog.getByText('Model weights are not fully cached.', {exact:true}).waitFor();
      await task.selectOption('image');
      await dialog.getByText('Model weights are cached in this browser.', {exact:true}).waitFor();
      console.log(JSON.stringify({ weights: [...weights], image, speech }));
      return;
    }
    async function run(key, text, second) {
      await task.selectOption(key);
      await dialog.getByLabel('First text', { exact: true }).fill(text);
      if (second) await dialog.getByLabel('Second text', { exact: true }).fill(second);
      await dialog.getByRole('button', { name: 'Approve and run model' }).click();
      return finished();
    }
    const similarity = await run('similarity', 'build a website', 'إنشاء موقع إلكتروني');
    assert.ok(Number(similarity.split(': ').at(-1)) > .8);
    await task.selectOption('topic');
    await dialog.getByLabel('First text', {exact:true}).fill('The goalkeeper saved a penalty in a football match.');
    const topics = dialog.getByLabel('Candidate topics');
    await topics.fill('sport,sport');
    await dialog.getByRole('button', {name:'Approve and run model'}).click();
    await dialog.getByText('Enter two to eight distinct topics', {exact:false}).waitFor();
    await topics.fill('cooking,football and sport,astronomy');
    await dialog.getByRole('button', {name:'Approve and run model'}).click();
    assert.equal(await finished(), 'football and sport');
    const passage = 'A new public library opened near the school. The library offers computer classes to residents. It has a reading room.';
    const keywords = (await run('keywords', passage)).split(' · ');
    assert.equal(new Set(keywords).size, 5);
    assert.ok(keywords.every(word => passage.includes(word)));
    assert.ok(keywords.includes('library'));
    const summary = await run('summary', passage);
    assert.ok(passage.includes(summary) && summary.length < passage.length);
    const french = await run('translation', 'The library is open.');
    assert.match(french, /bibliothèque.*ouvert/i);
    assert.equal(await run('sentiment', 'The broken printer ruined my day.'), 'Negative');
    assert.equal(await run('sentiment', 'I love this library. It is my favorite place to read.'), 'Positive');
    const generated = await run('generation', 'Continue this sentence: The library has many');
    assert.ok(generated.length >= 5 && generated !== 'The model returned no text.');
    assert.deepEqual([...weights].sort((a, b) => a - b), [35759127, 59339331, 118308185]);
    assert.deepEqual(uploads, []);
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
