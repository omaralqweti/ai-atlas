'use strict';
const tools = require('../../tools.json');
const { atlasPricing } = require('../../catalog-facts.js');
const previews = require('../../assets/previews/manifest.json');
const fs = require('node:fs');
const { inspectPricing } = require('./pricing-evidence.cjs');
const statePath = process.env.ATLAS_PRICE_STATE;
const previous = statePath && fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
const next = {...previous};
const now = Date.now();
const week = Math.floor(now / 604800000);
const endpoints = tools.map(tool => [tool.id, 'official site', tool.url]);
const prices = Object.entries(atlasPricing).map(([id, plan]) => [id, 'pricing source', plan[1]]);
const icons = Object.entries(previews.logos).map(([id, url]) => [id, 'publisher icon', url]);
const batch = [...prices, ...icons, ...Array.from({ length: Math.min(24, endpoints.length) },
  (_, i) => endpoints[(week * 24 + i) % endpoints.length])];

async function probe([id, kind, url]) {
  try {
    const address = new URL(url);
    if (address.protocol !== 'https:' || address.username || address.password) throw Error('Unapproved URL format');
    if (kind === 'pricing source') {
      const evidence = await inspectPricing(url, previous[id]);
      if (evidence.amounts) next[id] = {url, amounts:evidence.amounts, checkedAt:new Date(now).toISOString()};
      return {id, kind, url, ...evidence};
    }
    const response = await fetch(address, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(7000) });
    const outcome = response.ok ? 'reachable' : response.status === 404 || response.status === 410 ? 'possible broken link' :
      'manual review needed';
    return { id, kind, url, status: response.status, outcome };
  } catch {
    return { id, kind, url, outcome: 'network or URL error; check manually' };
  }
}

(async () => {
  const checked = [];
  for (let i = 0; i < batch.length; i += 3) {
    checked.push(...await Promise.all(batch.slice(i,i+3).map(probe)));
    if (i+3 < batch.length) await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (statePath) {
    fs.writeFileSync(statePath + '.tmp', JSON.stringify(next));
    fs.renameSync(statePath + '.tmp', statePath);
  }
  const oldPricing = Object.entries(atlasPricing).filter(([, plan]) =>
    !Number.isFinite(Date.parse(plan[4])) || now - Date.parse(plan[4]) > 90 * 86400000).map(([id, plan]) => ({ id, date: plan[4] }));
  const previewSet = new Set(previews.tools);
  console.log(JSON.stringify({ checkedAt: new Date(now).toISOString(), oldPricing,
    pricingNotDocumented: tools.filter(tool => !Object.hasOwn(atlasPricing, tool.id)).map(tool => tool.id),
    noInterfacePreview: tools.filter(tool => !previewSet.has(tool.id)).map(tool => tool.id), checked }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
