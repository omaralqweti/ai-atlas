'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const tools = require('../../tools.json');
const {credits} = require('../../assets/previews/manifest.json');
const read = path => readFileSync(resolve(__dirname, '../..', path), 'utf8');
const origin = 'https://omaralqweti.github.io/ai-atlas/';
const sitemap = new Set([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

for (const lang of ['ar','en']) {
  test(lang + ' profiles preserve SEO, evidence, attribution and localized app handoff', () => {
    for (const tool of tools) {
      const path = lang + '/tools/' + tool.id + '/';
      const html = read(path + 'index.html');
      const includes = value => assert.ok(html.includes(value), path + ' missing ' + value);
      includes(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`);
      includes(`rel="canonical" href="${origin + path}"`);
      assert.ok(sitemap.has(origin + path), path);
      for (const other of ['ar','en']) {
        includes(`hreflang="${other}" href="${origin + other}/tools/${tool.id}/"`);
      }
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
      assert.equal(schema.name, tool.name, path);
      assert.equal(schema.url, origin + path, path);
      includes(`href="../../../?tool=${tool.id}&amp;lang=${lang}"`);
      includes(`href="${escape(tool.url)}"`);
      if (tool.verification) {
        includes(`href="${escape(tool.verification.source)}"`);
        includes(`datetime="${tool.verification.checked}"`);
      }
      const credit = credits[tool.id];
      assert.equal(html.includes('<figure>'), Boolean(credit), path);
      if (credit) {
        includes(`src="../../../assets/previews/${tool.id}.webp"`);
        includes(`href="${escape(credit.source)}"`);
        includes(`href="${escape(credit.licenseUrl)}"`);
      }
    }
  });
}
