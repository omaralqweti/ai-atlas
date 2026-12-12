'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../../atlas-intelligence.js');
const tools = require('../../tools.json');
const { atlasPricing } = require('../../catalog-facts.js');

test('graph covers the catalog and only presents documented free alternatives', () => {
  const graph = engine.graph(tools, tool => ({ tasks: [tool.focus], price: atlasPricing[tool.id] }));
  assert.equal(graph.nodes.size, tools.length);
  assert.equal([...graph.categories.values()].flat().length, tools.length);
  for (const tool of tools) for (const edge of graph.related(tool.id, true)) {
    assert.notEqual(edge.node.tool.id, tool.id);
    assert.equal(edge.node.tool.category, tool.category);
    assert.equal(edge.node.price[3], true);
  }
  assert.deepEqual(graph.related('unknown'), []);
});

test('intent routes Arabic, Gulf and English requests and recognizes whole names', () => {
  for (const [query, expected] of [
    ['أبغى تقارن بين Claude وChatGPT','compare'], ['وش بدائل Claude؟','alternatives'],
    ['سو لي خطة حق موقع','mission'], ['Write a prompt','prompt'],
    ['Add Canva to favorites','favorite'], ['احفظ Canva في مشروعي','project'],
    ['أبغى أداة ببلاش للفيديو','find'], ['find an Android tool','find']
  ]) assert.equal(engine.intent(query), expected);
  assert.deepEqual(engine.named('Compare Claude with ChatGPT', tools).map(tool => tool.id).sort(), ['chatgpt','claude']);
  assert.deepEqual(engine.named('a boltless design',tools), []);
});

test('release catalog survives live refresh without resurrecting deleted legacy rows', () => {
  const chat = tools.find(tool => tool.id === 'chatgpt');
  const ollama = tools.find(tool => tool.id === 'ollama');
  const legacyClaude = tools.find(tool => tool.id === 'claude');
  const live = { ...chat, description_ar: 'Updated live text' };
  const merged = engine.mergeCatalog([chat, legacyClaude, ollama], [live]);
  assert.deepEqual(merged.map(tool => tool.id), ['chatgpt', 'ollama']);
  assert.equal(merged[0].description_ar, 'Updated live text');
  assert.equal(merged[1].verification, ollama.verification);
  const same = engine.mergeCatalog([ollama], [{
    ...ollama, verification: { source: 'https://example.invalid' }, description_en: 'untrusted replacement'
  }]);
  assert.equal(same[0].verification.source, ollama.verification.source);
  assert.equal(same[0].description_en, ollama.description_en);
  const different = engine.mergeCatalog([ollama], [{ ...ollama, url: 'https://example.com/' }]);
  assert.equal(different[0].verification, undefined);
  const duplicate = engine.mergeCatalog([ollama], [{ ...ollama, id: 'live-ollama' }]);
  assert.deepEqual(duplicate.map(tool => tool.id), ['live-ollama']);
});

test('one evidence policy applies to Gulf free requests, numeric caps and platform constraints', () => {
  assert.equal(engine.intent('I need a tool for my science project'), 'find');
  assert.equal(engine.intent('Find a free plan for video editing'), 'find');
  assert.equal(engine.constraints('أبي أسوي فيديو بدون ما أدفع').free, true);
  assert.equal(engine.constraints('أحتاج أداة مجانًا للدراسة').free, true);
  assert.equal(engine.constraints('أداة لأندرويد تحت ٢٠٫٥٠ دولار').cap, 20.5);
  assert.deepEqual(engine.constraints('Free tool for iPhone with Arabic support'), {
    free: true, cap: Infinity, platform: 'ios', arabic: true
  });
  assert.equal(engine.constraints('Budget $48 per year').cap, Infinity);
  const requirements = engine.constraints('Create a design on Android for under $10');
  assert.equal(engine.fits({ price: ['8', '', '', false], evidence: { platforms: ['android'] } }, requirements), true);
  assert.equal(engine.fits({ evidence: { platforms: ['android'] } }, requirements), false);
  assert.equal(engine.fits({ price: ['8', '', '', false] }, requirements), false);
  assert.equal(engine.fits({ price: ['50', '', '', true], evidence: { platforms: ['android'] } }, requirements), true);
});

test('dated evidence preserves live deletions, pricing and later editorial changes', () => {
  const release = tools.find(tool => tool.id === 'rytr');
  const original = { ...release, ...release.prior_listing, pricing: 'paid' };
  const [updated] = engine.mergeCatalog([release], [original]);
  assert.equal(updated.description_ar, release.description_ar);
  assert.equal(updated.pricing, 'paid');
  assert.equal(updated.verification, release.verification);
  const [edited] = engine.mergeCatalog([release], [{...original, description_ar:'تحرير أحدث'}], [updated]);
  assert.equal(edited.description_ar, 'تحرير أحدث');
  assert.equal(edited.verification, undefined);
  assert.equal(edited.description_en, undefined);
  assert.equal(original.description_ar, release.prior_listing.description_ar);
});
