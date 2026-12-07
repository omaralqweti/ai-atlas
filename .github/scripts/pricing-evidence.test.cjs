'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {inspectPricing, listedAmounts} = require('./pricing-evidence.cjs');
const url = 'https://example.org/pricing';
const page = html => async () => new Response(html, {headers:{'Content-Type':'text/html'}});

test('price evidence ignores markup, repeated amounts and script content', () => {
  assert.deepEqual(listedAmounts('<script>x="$999"</script><b>$</b>19.99 USD 1,250 <!-- $8 --> &#36;19.99'), [19.99,1250]);
});

test('price monitor compares successful observations of the same source', async () => {
  const previous = {url, amounts:[10,20]};
  const changed = await inspectPricing(url, previous, page('$10 monthly or USD 24 annually'));
  assert.deepEqual(changed.added,[24]);
  assert.deepEqual(changed.removed,[20]);
  assert.match((await inspectPricing(url, previous, page('$20 $10'))).outcome,/unchanged/);
  assert.match((await inspectPricing(url, {...previous,url:url+'/old'}, page('$20'))).outcome,/initial/);
});

test('unreadable, blocked, oversize and redirected pricing sources yield no new baseline', async () => {
  for (const request of [page('<p>Loading…</p>'),page('$10'+'a'.repeat(2*1024*1024)),
    async () => new Response('$10',{status:403}), async () => Response.redirect(url+'/other')]) {
    assert.equal((await inspectPricing(url, {url,amounts:[20]}, request)).amounts, undefined);
  }
});
