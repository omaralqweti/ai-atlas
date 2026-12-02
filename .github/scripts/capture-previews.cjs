'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '../..');
const OUTPUT = path.join(ROOT, 'assets/previews');
const CONCURRENCY = 4;
const NAVIGATION_TIMEOUT = 20_000;
const AUTH_SEGMENTS = new Set(['login', 'log-in', 'signin', 'sign-in', 'auth', 'verify', 'verification', 'account', 'challenge', 'security']);
const AUTH_TITLE = /sign[ -]?in|log[ -]?in|login|create account|verify your account|two[ -]?factor|one[ -]?time code/i;
const BLOCKED_PAGE = /verify you are human|access denied|just a moment|captcha|security check|unusual traffic|request blocked|enable javascript and cookies to continue/i;
const ERROR_TITLE = /^(?:404|403|500|error|page not found|access denied|service unavailable)/i;

async function looksLikeAuthOrBlock(page, response) {
  if (!response || response.status() >= 400) return true;
  const current = new URL(page.url());
  if (current.pathname.split('/').some(segment => AUTH_SEGMENTS.has(segment.toLowerCase()))) return true;

  const title = await page.title().catch(() => '');
  if (ERROR_TITLE.test(title.trim()) || AUTH_TITLE.test(title.trim())) return true;

  const body = await page.locator('body').innerText({ timeout: 3_000 }).catch(() => '');
  if (!body.trim() || BLOCKED_PAGE.test(body.slice(0, 20_000))) return true;

  const passwordFields = await page.locator('input[type="password"]:visible').count().catch(() => 0);
  if (passwordFields > 0) return true;
  return false;
}

async function capture(browser, tool) {
  let page;
  try {
    const source = new URL(tool.url);
    if (source.protocol !== 'https:') return { id: tool.id, status: 'skipped', reason: 'non-https URL' };

    page = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
      locale: 'en-US'
    });
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT);
    const response = await page.goto(source.href, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(900);

    if (await looksLikeAuthOrBlock(page, response)) {
      return { id: tool.id, status: 'skipped', reason: 'login, challenge, error, or unavailable page' };
    }

    const screenshot = await page.screenshot({
      type: 'png',
      animations: 'disabled',
      timeout: 10_000
    });
    await sharp(screenshot)
      .resize(1280, 720, { fit: 'cover', position: 'top' })
      .webp({ quality: 78, effort: 4 })
      .toFile(path.join(OUTPUT, tool.id + '.webp'));

    return { id: tool.id, status: 'saved' };
  } catch (error) {
    return { id: tool.id, status: 'skipped', reason: String(error.message || error).slice(0, 120) };
  } finally {
    if (page) await page.close().catch(() => {});
  }
}

async function main() {
  const tools = JSON.parse(await fs.readFile(path.join(ROOT, 'tools.json'), 'utf8'));
  await fs.mkdir(OUTPUT, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  let saved = 0;
  let skipped = 0;
  try {
    for (let offset = 0; offset < tools.length; offset += CONCURRENCY) {
      const batch = tools.slice(offset, offset + CONCURRENCY);
      const results = await Promise.all(batch.map(tool => capture(browser, tool)));
      for (const result of results) {
        if (result.status === 'saved') {
          saved += 1;
          console.log('Saved preview:', result.id);
        } else {
          skipped += 1;
          console.log('Skipped preview:', result.id, '-', result.reason);
        }
      }
    }
  } finally {
    await browser.close();
  }
  const imageIds = (await fs.readdir(OUTPUT))
    .filter(file => /^[a-z0-9-]+\.webp$/i.test(file))
    .map(file => file.slice(0, -5))
    .sort();
  await fs.writeFile(
    path.join(OUTPUT, 'manifest.json'),
    JSON.stringify({ version: 1, tools: imageIds }) + '\n',
    'utf8'
  );
  console.log(`Preview capture complete: ${saved} saved, ${skipped} skipped, ${tools.length} tools in catalog.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
