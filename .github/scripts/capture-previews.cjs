'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const { createHash } = require('node:crypto');
const ROOT = path.resolve(__dirname, '../..');
const OUTPUT = path.join(ROOT, 'assets/previews');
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
    const bytes = Buffer.isBuffer(file) ? file.length : (await fs.stat(file)).size;
    const reasons = [];
    if (deviation < 1.6 || colors.size < 5) reasons.push('nearly uniform image');
    if (deviation < 9 && whiteRatio > 0.965 && colors.size < 45) reasons.push('almost blank white page');
    if (deviation < 18 && blackRatio > 0.94 && colors.size < 70 && bytes < 18_000) reasons.push('mostly empty dark loading page');
    if (sharpness < 50 && deviation < 30) reasons.push('too few crisp interface edges');
    if (bytes < 2_500 && deviation < 5) reasons.push('suspiciously small image');
    if (metadata.width / metadata.height < .8 || metadata.width / metadata.height > 3.5) reasons.push('unsupported aspect ratio');
    if (bytes > 12 * 1024 * 1024) reasons.push('oversize source');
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
  if (!response || response.status() !== 200) return false;
  const current = new URL(page.url());
  if (current.pathname.split('/').some(segment => AUTH_SEGMENTS.has(segment.toLowerCase()))) return false;
  const title = await page.title().catch(() => '');
  if (ERROR_TITLE.test(title.trim()) || AUTH_TITLE.test(title.trim())) return false;
  const body = await page.locator('body').innerText({ timeout: 3_000 }).catch(() => '');
  if (body.trim().length < 80 || ERROR_TITLE.test(body.trim()) || AUTH_TITLE.test(body.trim().split('\n')[0]) || BLOCKED_PAGE.test(body.slice(0, 20_000))) return false;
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


async function capture(browser, rule) {
  const page = await browser.newPage({ viewport: {width:1440,height:900}, locale:'en-US',
    serviceWorkers:'block', acceptDownloads:false, reducedMotion:'reduce' });
  try {
    await page.route('**/*', route => {
      const request = route.request();
      const allowed = ['GET','HEAD'].includes(request.method()) &&
        new URL(request.url()).origin === new URL(rule.page).origin;
      return allowed ? route.fallback() : route.abort();
    });
    const response = await page.goto(rule.page, {waitUntil:'domcontentloaded',timeout:NAVIGATION_TIMEOUT});
    if (!response || response.status() !== 200 || page.url() !== rule.page) throw new Error('redirect or access restriction');
    await waitForRenderedContent(page);
    await dismissConsent(page);
    if (!await pageIsAllowed(page,response)) throw new Error('login, error or incomplete UI');
    const surface = page.locator(rule.selector);
    await surface.waitFor({state:'visible',timeout:5000});
    if (!await surface.locator('button,textarea,input,canvas,[role=grid]').count()) throw new Error('no UI controls');
    return await surface.screenshot({animations:'disabled',timeout:10000});
  } finally { await page.close(); }
}

async function normalize(bytes) {
  const source = await inspectImage(bytes);
  if (!source.valid) throw new Error(source.reasons.join(', ') || 'invalid image');
  const webp = await sharp(bytes,{limitInputPixels:40000000}).resize(1024,576,{
    fit:'contain',background:'#101c30',withoutEnlargement:true
  }).webp({quality:89,effort:4}).toBuffer();
  const result = await inspectImage(webp);
  if (!result.valid || webp.length > 240*1024) throw new Error(result.reasons.join(', ') || 'oversize WebP');
  return webp;
}

// Compare both the exact content and a small luminance map (including re-encodes).
async function remember(seen, id, bytes) {
  const pixels = await sharp(bytes).resize(32,18,{fit:'fill'}).greyscale().raw().toBuffer();
  for (const [other, reference] of seen) {
    if (id === other) continue;
    let sum = 0;
    for (let i=0;i<pixels.length;i++) sum += Math.abs(pixels[i]-reference[i]);
    if (sum/pixels.length < 1.5) throw new Error(id + ' duplicates ' + other);
  }
  seen.set(id,pixels);
}
async function main() {
  const tools = JSON.parse(await fs.readFile(path.join(ROOT, 'tools.json'), 'utf8'));
  const seen = new Map();
  const manifest = JSON.parse(await fs.readFile(path.join(OUTPUT, 'manifest.json'), 'utf8'));
  const known = new Set(tools.map(tool => tool.id));
  const ids = new Set(manifest.tools);
  const isHttps = value => {
    if (typeof value !== 'string' || !URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  };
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
  for (const [id, hash] of Object.entries(manifest.vectorLogos || {})) {
    if (!known.has(id) || !Object.hasOwn(manifest.logos,id) || Object.hasOwn(manifest.localLogos,id)) throw new Error('Invalid SVG mapping: ' + id);
    const bytes = await fs.readFile(path.join(ROOT,'assets/logos',id + '.svg'));
    if (bytes.length > 100000 || createHash('sha256').update(bytes).digest('hex') !== hash ||
        /<script|<foreignObject|<!ENTITY|\bon\w+\s*=|href=["'](?!#|data:image\/(?:png|jpeg);base64,)/i.test(bytes.toString()) ||
        (await sharp(bytes).metadata()).format !== 'svg') throw new Error('Invalid SVG: ' + id);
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
    await remember(seen,id,bytes);
    const checksum = createHash('sha256').update(bytes).digest('hex');
    if (checksum !== credit.sha256) throw new Error('Preview differs from reviewed asset: ' + id);
    const { valid, reasons, metrics } = await inspectImage(file);
    if (!valid || bytes.length > 240*1024 || (await sharp(bytes).metadata()).format !== 'webp' || metrics.width !== 1024 || metrics.height !== 576) rejected.push(id + ': ' + reasons.join(', '));
  }
  console.log(`Preview audit: ${ids.size - rejected.length}/${ids.size} passed. ${tools.length - ids.size} covers; ${Object.keys(manifest.logos).length} official icons.`);
  if (rejected.length) throw new Error(rejected.join('\n'));
}
module.exports = {inspectImage, normalize, remember, capture, audit:main};
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
