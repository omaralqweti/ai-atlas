'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const read = file => readFileSync(resolve(__dirname, '../..', file), 'utf8');

test('public Supabase clients use the same immutable SDK and integrity metadata on retry', () => {
  const app = read('app.js');
  const url = app.match(/script\.src = '(https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@\d+\.\d+\.\d+\/dist\/umd\/supabase\.js)'/)[1];
  const integrity = app.match(/script\.integrity = '(sha384-[A-Za-z0-9+/]{64})'/)[1];
  assert.ok(app.includes("script.crossOrigin = 'anonymous'"));
  assert.ok(app.includes("script.referrerPolicy = 'no-referrer'"));
  for (const path of ['studio-v2.html','studio-v3.html','community.html']) {
    const tags = read(path).match(/<script [^>]*supabase-js[^>]*>/g);
    assert.equal(tags.length, 1, path);
    for (const attr of [`src="${url}"`,`integrity="${integrity}"`,'crossorigin="anonymous"','referrerpolicy="no-referrer"']) {
      assert.ok(tags[0].includes(attr), path + ' missing ' + attr);
    }
  }
  const community = read('community.html');
  for (const key of ['integrity','crossOrigin','referrerPolicy']) {
    assert.ok(community.includes(`script.${key} = sdk.${key}`));
  }
});

test('homepage and offline shell agree on versioned scripts, styles and visual manifest', () => {
  const html = read('index.html');
  const shell = read('atlas-offline.js');
  const versions = [...html.matchAll(/(?:src|href)="(?:\.\/)?([\w.-]+\.(?:js|css)\?v=[\w.-]+)"/g)];
  assert.ok(versions.length >= 12);
  for (const [,asset] of versions) assert.ok(shell.includes("'" + asset + "'"), asset);
  const manifest = read('app.js').match(/assets\/previews\/manifest.json\?v=[\w.-]+/)[0];
  assert.ok(shell.includes("'" + manifest + "'"));
});
