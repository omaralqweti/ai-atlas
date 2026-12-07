'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { createHash } = require('node:crypto');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');

const ROOT = path.resolve(__dirname, '../..');
const AUDIT = process.argv.includes('--audit');
const OUTPUT = AUDIT ? path.join(ROOT, 'assets/previews') : mkdtempSync(path.join(tmpdir(), 'atlas-preview-candidates-'));
const CONCURRENCY = 3;
// Public product-page candidates; review screenshots and reuse permissions before publication.
const ALTERNATIVE_SOURCES = {
  'chatgpt': ['https://openai.com/chatgpt/overview/'],
  'claude': ['https://www.anthropic.com/claude'],
  'deepseek': ['https://www.deepseek.com/'],
  'canva': ['https://www.canva.com/ai-image-generator/'],
  'midjourney': ['https://www.midjourney.com/'],
  'microsoft-copilot': ['https://www.microsoft.com/en-us/microsoft-copilot/']
};
// Alternative captures are staged outside the live manifest for manual review.
// Visually rejected published captures; require a successful manual review before re-enabling.
const VISUAL_HOLD = new Set(["dataiku", "huggingchat", "krea", "make", "semantic-scholar"]);
const REVIEW = path.join(ROOT, 'assets/previews/review');

// One-time repair list. Names are normalized to match catalogue names or IDs.
const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const REPAIR = new Set(['Pitch','ProWritingAid','Make','MagicSchool','Krisp','Semantic Scholar','Khan Academy','Fireflies'].map(normalize));
const REVISION = 'directory-2.2';
const STATE = path.join(OUTPUT, 'repair-state.json');
const NAVIGATION_TIMEOUT = 25_000;
const AUTH_SEGMENTS = new Set(['login', 'log-in', 'signin', 'sign-in', 'auth', 'verify', 'verification', 'account', 'challenge', 'security']);
const AUTH_TITLE = /sign[ -]?in|log[ -]?in|login|create account|verify your account|two[ -]?factor|one[ -]?time code/i;
const BLOCKED_PAGE = /verify you are human|access denied|just a moment|captcha|security check|unusual traffic|request blocked|enable javascript and cookies to continue/i;
const ERROR_TITLE = /^(?:404|403|500|error|page not found|access denied|service unavailable)/i;

async function inspectImage(file) {
  try {
    const metadata = await sharp(file).metadata();
    const { data, info } = await sharp(file).resize(96, 54, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const channels = info.channels;
    let sum = 0, sumSquares = 0, white = 0, black = 0;
    const colors = new Set();
    for (let i = 0; i < data.length; i += channels) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const luminance = (r * 0.2126) + (g * 0.7152) + (b * 0.0722);
      sum += luminance;
      sumSquares += luminance * luminance;
      if (Math.min(r, g, b) > 246) white++;
      if (Math.max(r, g, b) < 10) black++;
      colors.add((r >> 4) + ',' + (g >> 4) + ',' + (b >> 4));
    }
    const count = data.length / channels;
    const mean = sum / count;
    const deviation = Math.sqrt(Math.max(0, sumSquares / count - mean * mean));
    const whiteRatio = white / count;
    const blackRatio = black / count;
    const luminance = new Float32Array(count);
    for (let i = 0, pixel = 0; i < data.length; i += channels, pixel++) {
      luminance[pixel] = (data[i] * 0.2126) + (data[i + 1] * 0.7152) + (data[i + 2] * 0.0722);
    }
    let lapSum = 0, lapSquares = 0, lapCount = 0;
    for (let y = 1; y < info.height - 1; y++) {
      for (let x = 1; x < info.width - 1; x++) {
        const p = y * info.width + x;
        const laplacian = (4 * luminance[p]) - luminance[p - 1] - luminance[p + 1] - luminance[p - info.width] - luminance[p + info.width];
        lapSum += laplacian;
        lapSquares += laplacian * laplacian;
        lapCount++;
      }
    }
    const lapMean = lapSum / lapCount;
    const sharpness = Math.max(0, lapSquares / lapCount - lapMean * lapMean);
    const bytes = (await fs.stat(file)).size;
    const reasons = [];
    if (deviation < 1.6 || colors.size < 5) reasons.push('nearly uniform image');
    if (deviation < 9 && whiteRatio > 0.965 && colors.size < 45) reasons.push('almost blank white page');
    if (deviation < 18 && blackRatio > 0.94 && colors.size < 70 && bytes < 18_000) reasons.push('mostly empty dark loading page');
    if (sharpness < 50 && deviation < 30) reasons.push('too few crisp interface edges');
    if (bytes < 2_500 && deviation < 5) reasons.push('suspiciously small image');
    if (metadata.width < 800 || metadata.height < 450) reasons.push('preview resolution below 800x450');
    return {
      valid: reasons.length === 0,
      reasons,
      metrics: { width: metadata.width, height: metadata.height, deviation: Number(deviation.toFixed(2)), sharpness: Number(sharpness.toFixed(2)), colors: colors.size, whiteRatio: Number(whiteRatio.toFixed(3)), blackRatio: Number(blackRatio.toFixed(3)), bytes }
    };
  } catch (error) {
    return { valid: false, reasons: ['unreadable image: ' + String(error.message || error).slice(0, 100)] };
  }
}

async function pageIsAllowed(page, response) {
  if (!response || response.status() >= 400) return false;
  const current = new URL(page.url());
  if (current.pathname.split('/').some(segment => AUTH_SEGMENTS.has(segment.toLowerCase()))) return false;
  const title = await page.title().catch(() => '');
  if (ERROR_TITLE.test(title.trim()) || AUTH_TITLE.test(title.trim())) return false;
  const body = await page.locator('body').innerText({ timeout: 3_000 }).catch(() => '');
  if (body.trim().length < 80 || BLOCKED_PAGE.test(body.slice(0, 20_000))) return false;
  if (await page.locator('input[type="password"]:visible').count().catch(() => 0)) return false;
  return true;
}

async function waitForRenderedContent(page) {
  await page.waitForFunction(() => {
    const body = document.body;
    if (!body || body.innerText.trim().length < 80) return false;
    const candidates = [...document.querySelectorAll('main, [role="main"], article, form, textarea, [contenteditable="true"]')];
    return candidates.some(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return rect.width > 120 && rect.height > 40 && style.visibility !== 'hidden' && style.display !== 'none';
    }) || body.scrollHeight > innerHeight * 1.15;
  }, undefined, { timeout: 15_000 }).catch(() => {});
  await page.evaluate(async () => {
    if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 2_000))]);
    await Promise.race([Promise.all([...document.images].filter(image => image.loading !== 'lazy').map(image => image.decode?.().catch(() => {}))), new Promise(resolve => setTimeout(resolve, 5000))]);
  }).catch(() => {});

  // Wait until the visible layout is steady across consecutive samples. This
  // avoids saving hero skeletons and initial app loading shells as previews.
  let last = '';
  let stable = 0;
  for (let attempt = 0; attempt < 10 && stable < 2; attempt++) {
    const sample = await page.evaluate(() => [document.body?.innerText?.length || 0, document.body?.scrollHeight || 0, document.querySelectorAll('main, [role="main"], article, form, textarea, [contenteditable="true"]').length].join(':')).catch(() => '');
    if (sample && sample === last) stable++;
    else stable = 0;
    last = sample;
    await page.waitForTimeout(700);
  }
}

async function dismissConsent(page) {
  // Only click explicit rejection / essential-only choices; never bypass access controls.
  const labels = /^(reject all|reject all cookies|decline all|decline optional cookies|only necessary cookies|necessary cookies only|necessary only|essential cookies only|use necessary cookies only|reject non-essential|deny all)$/i;
  for (const frame of page.frames()) {
    const button = frame.getByRole('button', { name: labels }).first();
    if (await button.isVisible().catch(() => false)) {
      await button.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(700);
    }
  }
}

async function capture(browser, tool, sourceUrl = tool.url, destination = OUTPUT) {
  let page;
  const target = path.join(destination, tool.id + '.webp');
  const temporary = path.join(OUTPUT, '.' + tool.id + '.check.png');
  const candidate = path.join(OUTPUT, '.' + tool.id + '.candidate.webp');
  try {
    const source = new URL(sourceUrl);
    if (source.protocol !== 'https:') return { id: tool.id, status: 'skipped', reason: 'non-https URL' };
    page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'en-US', colorScheme: 'light' });
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT);
    const response = await page.goto(source.href, { waitUntil: 'domcontentloaded' });
    await waitForRenderedContent(page);
    await dismissConsent(page);
    await waitForRenderedContent(page);
    if (!(await pageIsAllowed(page, response))) return { id: tool.id, status: 'skipped', reason: 'login, challenge, error, or incomplete page' };

    await page.screenshot({ path: temporary, type: 'png', animations: 'disabled', timeout: 15_000 });
    const imageCheck = await inspectImage(temporary);
    if (!imageCheck.valid) return { id: tool.id, status: 'skipped', reason: 'captured page failed quality check: ' + imageCheck.reasons.join(', ') };

    await sharp(temporary).resize(1280, 720, { fit: 'cover', position: 'top' }).webp({ quality: 80, effort: 4 }).toFile(candidate);
    const outputCheck = await inspectImage(candidate);
    if (!outputCheck.valid) {
      return { id: tool.id, status: 'skipped', reason: 'compressed image failed quality check' };
    }
    await fs.rename(candidate, target);
    return { id: tool.id, status: 'saved' };
  } catch (error) {
    return { id: tool.id, status: 'skipped', reason: String(error.message || error).slice(0, 120) };
  } finally {
    await fs.rm(temporary, { force: true }).catch(() => {});
    await fs.rm(candidate, { force: true }).catch(() => {});
    if (page) await page.close().catch(() => {});
  }
}

async function captureWithAlternatives(browser, tool) {
  const primary = await capture(browser, tool);
  if (primary.status === 'saved') return primary;
  for (const url of ALTERNATIVE_SOURCES[tool.id] || []) {
    if (url.replace(/\/$/, '') === tool.url.replace(/\/$/, '')) continue;
    await fs.mkdir(REVIEW, { recursive: true });
    const staged = path.join(REVIEW, tool.id + '.webp');
    if ((await inspectImage(staged)).valid) return { id: tool.id, status: 'review', reason: 'existing candidate awaiting review' };
    const result = await capture(browser, tool, url, REVIEW);
    if (result.status === 'saved') {
      await fs.writeFile(path.join(REVIEW, tool.id + '.json'), JSON.stringify({ source: url, status: 'pending-review' }, null, 2) + '\n');
      return { id: tool.id, status: 'review', reason: url };
    }
    console.log('Alternative unavailable:', tool.id, url, result.reason);
  }
  return primary;
}

async function main() {
  const tools = JSON.parse(await fs.readFile(path.join(ROOT, 'tools.json'), 'utf8'));
  if (AUDIT) {
    const manifest = JSON.parse(await fs.readFile(path.join(OUTPUT, 'manifest.json'), 'utf8'));
    const known = new Set(tools.map(tool => tool.id));
    const ids = new Set(manifest.tools);
    const isHttps = value => typeof value === 'string' && /^https:\/\/[^/]+/.test(value);
    if (manifest.version !== 3 || ids.size !== manifest.tools.length || !manifest.credits || !manifest.logos ||
        Object.keys(manifest.credits).length !== ids.size) throw new Error('Invalid visual manifest');
    for (const [id, url] of Object.entries(manifest.logos)) {
      if (!known.has(id) || !isHttps(url)) throw new Error('Invalid official icon: ' + id);
    }
    for (const [id, hash] of Object.entries(manifest.localLogos || {})) {
      if (!/^[a-z0-9-]+$/.test(id) || !Object.hasOwn(manifest.logos, id)) throw new Error('No logo source: ' + id);
      const buffer = await fs.readFile(path.join(ROOT, 'assets', 'logos', id + '.webp'));
      const metadata = await sharp(buffer).metadata();
      if (metadata.format !== 'webp' || metadata.width !== 128 || metadata.height !== 128 ||
          createHash('sha256').update(buffer).digest('hex') !== hash) throw new Error('Invalid local logo: ' + id);
    }
    for (const filename of await fs.readdir(OUTPUT)) {
      if (filename.endsWith('.webp') && !ids.has(filename.slice(0, -5))) throw new Error('Unlisted public image: ' + filename);
    }
    const rejected = [];
    for (const id of ids) {
      if (!known.has(id) || !/^[a-z0-9-]+$/.test(id)) throw new Error('Invalid preview ID: ' + id);
      const credit = manifest.credits[id];
      if (!credit?.author || !credit.license || !isHttps(credit.source) || !isHttps(credit.licenseUrl) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(credit.date)) throw new Error('Missing source or license: ' + id);
      const file = path.join(OUTPUT, id + '.webp');
      const bytes = await fs.readFile(file);
      const checksum = createHash('sha256').update(bytes).digest('hex');
      if (checksum !== credit.sha256) throw new Error('Preview differs from reviewed asset: ' + id);
      const { valid, reasons, metrics } = await inspectImage(file);
      if (!valid || metrics.width !== 1024 || metrics.height !== 576) rejected.push(id + ': ' + reasons.join(', '));
    }
    console.log(`Preview audit: ${ids.size - rejected.length}/${ids.size} passed. ${tools.length - ids.size} covers; ${Object.keys(manifest.logos).length} official icons.`);
    if (rejected.length) throw new Error(rejected.join('\n'));
    return;
  }
  console.log('Capturing review candidates in ' + OUTPUT);
  const { chromium } = require('playwright');
  await fs.mkdir(OUTPUT, { recursive: true });

  const existing = await fs.readdir(OUTPUT);
  const quality = new Map();
  const invalid = new Set();
  for (const name of existing.filter(file => /^[a-z0-9-]+\.webp$/i.test(file))) {
    const id = name.slice(0, -5);
    const result = await inspectImage(path.join(OUTPUT, name));
    quality.set(id, result);
    if (!result.valid) {
      invalid.add(id);
      console.log('Invalid preview:', id, '-', result.reasons.join(', '), JSON.stringify(result.metrics || {}));
    }
  }

  const toolIds = new Set(tools.map(tool => tool.id));
  for (const id of invalid) await fs.rm(path.join(OUTPUT, id + '.webp'), { force: true });
  let state = {};
  try { state = JSON.parse(await fs.readFile(STATE, 'utf8')); } catch {}
  const repairDone = new Set(state.revision === REVISION ? state.attempted || [] : []);
  const forced = tools.filter(tool => !repairDone.has(tool.id) && (REPAIR.has(normalize(tool.name)) || REPAIR.has(normalize(tool.id))));
  const forcedIds = new Set(forced.map(tool => tool.id));
  const targets = tools.filter(tool => /^[a-z0-9-]+$/i.test(tool.id) && !VISUAL_HOLD.has(tool.id) && (forcedIds.has(tool.id) || invalid.has(tool.id) || !quality.get(tool.id)?.valid));
  console.log(`Quality audit: ${quality.size - invalid.size} valid existing, ${invalid.size} invalid removed, ${targets.length - invalid.size} missing; capturing ${targets.length} including ${forced.length} targeted repairs.`);

  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  let saved = 0;
  let skipped = 0;
  let pendingReview = 0;
  try {
    for (let offset = 0; offset < targets.length; offset += CONCURRENCY) {
      const results = await Promise.all(targets.slice(offset, offset + CONCURRENCY).map(tool => captureWithAlternatives(browser, tool)));
      for (const result of results) {
        if (forcedIds.has(result.id)) repairDone.add(result.id);
        if (result.status === 'saved') {
          saved++;
          console.log('Saved valid preview:', result.id);
        } else if (result.status === 'review') {
          pendingReview++;
          console.log('Candidate awaiting review:', result.id, result.reason);
        } else {
          skipped++;
          console.log('Skipped preview:', result.id, '-', result.reason);
        }
      }
    }
  } finally {
    await browser.close();
  }

  await fs.writeFile(STATE, JSON.stringify({ revision: REVISION, attempted: [...repairDone].sort() }) + '\n');
  const validIds = [];
  for (const tool of tools) {
    if (VISUAL_HOLD.has(tool.id)) continue;
    const file = path.join(OUTPUT, tool.id + '.webp');
    try {
      if ((await inspectImage(file)).valid) validIds.push(tool.id);
      else await fs.rm(file, { force: true });
    } catch {}
  }
  // Drop old files for removed catalogue entries so the manifest represents
  // exactly the current catalogue and only images that passed the checks.
  for (const name of await fs.readdir(OUTPUT)) {
    if (/^[a-z0-9-]+\.webp$/i.test(name) && !toolIds.has(name.slice(0, -5))) await fs.rm(path.join(OUTPUT, name), { force: true });
  }
  await fs.writeFile(path.join(OUTPUT, 'manifest.json'), JSON.stringify({ version: 2, tools: validIds.sort() }) + '\n', 'utf8');
  console.log(`Preview quality complete: ${validIds.length} valid previews, ${saved} captured, ${invalid.size} invalid replaced, ${skipped} unavailable, ${pendingReview} pending review, ${tools.length - validIds.length} tools using branded fallback.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
