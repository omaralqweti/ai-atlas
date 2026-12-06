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
