'use strict';

const { readdirSync, readFileSync, existsSync } = require('node:fs');
const { resolve, relative, sep } = require('node:path');

const root = resolve(__dirname, '../..');
const files = readdirSync(root, { recursive: true })
  .filter(file => file.endsWith('.html') && !file.startsWith('.'));
const origin = 'https://omaralqweti.github.io';
const base = '/ai-atlas/';
let checked = 0;

for (const file of files) {
  const contents = readFileSync(resolve(root, file), 'utf8');
  const links = contents.matchAll(/<(?:a|link|script|img|source)\b[^>]*?\b(?:href|src)=(["'])(.*?)\1/gs);
  for (const [, , href] of links) {
    if (!href || href.startsWith('#')) continue;
    const address = new URL(href, origin + base + file.split(sep).join('/'));
    if (address.origin !== origin || !address.pathname.startsWith(base)) continue;
    const name = decodeURIComponent(address.pathname.slice(base.length));
    const target = resolve(root, name.endsWith('/') || !name ? name + 'index.html' : name);
    if (!existsSync(target)) throw new Error(`${file} links to missing ${relative(root, target)}`);
    checked += 1;
  }
}
console.log(`Checked ${checked} internal links across ${files.length} HTML pages`);
