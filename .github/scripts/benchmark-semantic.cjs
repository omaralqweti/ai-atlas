'use strict';

const { readFileSync } = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const catalog = require('../../tools.json');
const language = require('../../semantic-language.js');
const rows = readFileSync(path.join(__dirname, 'fixtures/semantic-v4.2.tsv'), 'utf8').trim().split('\n')
  .map(line => line.split('\t'));

async function benchmark() {
  const runtimePath = process.env.ATLAS_TRANSFORMERS_MODULE;
  const { env, pipeline } = await import(runtimePath ? pathToFileURL(runtimePath).href : '@huggingface/transformers');
  if (process.env.ATLAS_MODEL_PATH) {
    env.localModelPath = process.env.ATLAS_MODEL_PATH;
    env.allowRemoteModels = false;
  }
  const model = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8', device: 'cpu' });
  const texts = catalog.map(tool => [tool.name, tool.category, tool.category_ar, tool.focus, tool.description_ar].filter(Boolean).join(' | '));
  async function embed(items) {
    const result = [];
    for (let i = 0; i < items.length; i += 8) {
      result.push(...(await model(items.slice(i, i + 8), { pooling: 'mean', normalize: true })).tolist());
    }
    return result;
  }
  for (const expanded of [false, true]) {
    const passages = await embed(texts.map((text, index) => 'passage: ' +
      (expanded ? language.passage(text, catalog[index].category) : text)));
    const queries = await embed(rows.map(([, , text]) => 'query: ' + (expanded ? language.query(text) : text)));
    const groups = {};
    rows.forEach(([group, category], index) => {
      const q = queries[index];
      const ranked = passages.map((p, i) => [catalog[i].category, p.reduce((sum, term, j) => sum + term * q[j], 0)])
        .sort((a, b) => b[1] - a[1]);
      const metrics = groups[group] ??= { total: 0, top1: 0, top5: 0 };
      metrics.total++;
      if (ranked[0][0] === category) metrics.top1++;
      if (ranked.slice(0, 5).some(([type]) => type === category)) metrics.top5++;
    });
    console.log(expanded ? 'expanded' : 'baseline', JSON.stringify(groups));
  }
}
benchmark().catch(error => { console.error(error); process.exitCode = 1; });
