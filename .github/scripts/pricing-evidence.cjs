'use strict';

const limit = 2 * 1024 * 1024;

function listedAmounts(html) {
  const text = html.replace(/<!--[^]*?-->/g, ' ')
    .replace(/<(script|style|template)\b[^>]*>[^]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&#36;|&dollar;/gi, '$');
  const amounts = new Set();
  // Track dollar-denominated amounts as printed. A page may include multiple billing periods or currencies.
  for (const match of text.matchAll(/(?:\$|\bUSD\s+)\s*(\d+(?:,\d{3})*(?:\.\d+)?)(?![\d.,]\d)/gi)) {
    amounts.add(Number(match[1].replaceAll(',', '')));
  }
  return [...amounts].sort((a, b) => a - b);
}

async function inspectPricing(url, previous, request = fetch) {
  const response = await request(url, {redirect:'manual', signal:AbortSignal.timeout(10000),
    headers:{Accept:'text/html', 'Accept-Language':'en-US'}});
  const status = response.status;
  if (status !== 200 || !response.headers.get('content-type')?.includes('text/html') || !response.body) {
    await response.body?.cancel();
    return {status, outcome:'manual review needed'};
  }
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > limit) {
      await reader.cancel();
      return {status, outcome:'page exceeds review limit'};
    }
    chunks.push(Buffer.from(value));
  }
  const amounts = listedAmounts(Buffer.concat(chunks).toString('utf8'));
  if (!amounts.length) return {status, outcome:'no readable dollar amounts; check manually'};
  const sameSource = previous?.url === url && Array.isArray(previous.amounts);
  const added = sameSource ? amounts.filter(n => !previous.amounts.includes(n)) : [];
  const removed = sameSource ? previous.amounts.filter(n => !amounts.includes(n)) : [];
  const outcome = !sameSource ? 'initial price evidence' :
    added.length || removed.length ? 'listed amounts changed; review plans manually' : 'listed amounts unchanged';
  return {status, outcome, amounts, added, removed};
}

module.exports = {listedAmounts, inspectPricing};
