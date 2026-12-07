'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../../atlas-offline.js'), 'utf8');

test('offline shell stays scoped and excludes account configuration and external requests', async () => {
  const handlers = {};
  const scope = 'https://example.test/ai-atlas/';
  const reads = [];
  vm.runInNewContext(source, {
    URL, self: { registration: { scope }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    fetch: async () => { throw new Error('offline'); },
    caches: { open: async () => ({ match: async key => { reads.push(key); return 'cached'; } }) }
  });
  function request(url, mode = 'cors', method = 'GET') {
    let result;
    handlers.fetch({ request: { url, mode, method }, respondWith: promise => { result = promise; } });
    return result;
  }
  assert.equal(await request(scope + '?tool=canva', 'navigate'), 'cached');
  assert.equal(await request(scope + 'tools.json'), 'cached');
  assert.deepEqual(reads, [scope, scope + 'tools.json']);
  for (const path of ['ar/tools/chatgpt/', 'en/categories/data/', 'ar/guides/chatgpt-alternatives/']) {
    assert.equal(await request(scope + path + 'index.html', 'navigate'), 'cached');
    assert.equal(reads.at(-1), scope + path);
  }
  for (const path of ['community.html', 'studio-v3.html', 'en/tools/chatgpt/?token=private', 'ar/admin/owner/']) {
    assert.equal(request(scope + path, 'navigate'), undefined);
  }
  assert.equal(request(scope + 'tools.json?token=private'), undefined);
  assert.equal(request(scope + 'config.js'), undefined);
  assert.equal(request('https://supabase.example/session'), undefined);
  assert.equal(request(scope + 'tools.json', 'cors', 'POST'), undefined);
  assert.equal(request('https://example.test/another-site/tools.json'), undefined);
});
