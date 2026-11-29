"""Regression checks for Atlas Pages and public source refresh. No network required."""

import argparse
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urljoin
from html.parser import HTMLParser
import xml.etree.ElementTree as ET

import build
import refresh


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.alt = {}
        self.canonical = None
        self.structured = []
        self.schema = False
        self.dir = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'html':
            self.dir = attrs.get('dir')
        if tag in ('a', 'link') and attrs.get('href'):
            self.links.append(attrs['href'])
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.schema = True
        if tag == 'link' and attrs.get('rel') == 'alternate':
            self.alt[attrs['hreflang']] = attrs['href']
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs['href']

    def handle_endtag(self, tag):
        if tag == 'script':
            self.schema = False

    def handle_data(self, data):
        if self.schema:
            self.structured.append(json.loads(data))


class PublishingTests(unittest.TestCase):
    def test_all_canonical_pages_and_links(self):
        data = refresh.valid_catalog(json.loads((build.ROOT / 'tools.json').read_text()))
        with tempfile.TemporaryDirectory() as temp:
            dest = Path(temp)
            with redirect_stdout(io.StringIO()):
                build.build(dest, build.ROOT / 'tools.json', None)
            sitemap = ET.parse(dest / 'sitemap.xml')
            urls = [x.text for x in sitemap.findall('.//{*}loc')]
            self.assertEqual(len(urls), 1 + 2 * (1 + len(data) + len({i['category'] for i in data})))
            self.assertEqual(len(set(urls)), len(urls))
            for url in urls:
                route = url.removeprefix(build.SITE)
                local = dest / route / 'index.html'
                self.assertTrue(local.is_file(), url)
                if not route:
                    continue
                links = Links()
                links.feed(local.read_text())
                self.assertEqual(links.canonical, url)
                lang, tail = route.split('/', 1)
                for code in ('ar', 'en', 'x-default'):
                    suffix = ('ar' if code == 'x-default' else code) + '/' + tail
                    self.assertEqual(links.alt[code], build.SITE + suffix)
                self.assertEqual(links.dir, 'rtl' if lang == 'ar' else 'ltr')
                self.assertEqual(links.structured[0]['@graph'][0]['inLanguage'], lang)
                for href in links.links:
                    absolute = urljoin(url, href).split('#', 1)[0].split('?', 1)[0]
                    if absolute.startswith(build.SITE):
                        file = dest / absolute.removeprefix(build.SITE)
                        if absolute.endswith('/'):
                            file = file / 'index.html'
                        self.assertTrue(file.is_file(), f'{url} -> {href}')
                if '/tools/' in url:
                    self.assertIn('../../../?tool=' + route.split('/')[2], links.links)
            for forbidden in ('.git', 'db', 'scripts', '.github', 'README.md'):
                self.assertFalse((dest / forbidden).exists())
            self.assertTrue((dest / 'atlas-site-icon.png').read_bytes().startswith(b'\x89PNG'))

    def test_source_failure_retains_headline_and_success_date(self):
        date = '2026-11-01T00:00:00+00:00'
        old = refresh.feed_item('github-ai', 'Previous headline', 'https://github.blog/ai-and-ml/previous/', date)
        with tempfile.TemporaryDirectory() as t:
            path = Path(t)/'radar.json'
            path.write_text(json.dumps({'version':1, 'feeds':[{'id':'github-ai','lastSuccess': date}],
                                        'items':[old], 'checks':{'links':[], 'prices':[]}}))
            options = argparse.Namespace(radar=path, previous=False, catalog=None, check=False)
            with patch.object(refresh,'fetch',side_effect=OSError('offline')), redirect_stdout(io.StringIO()):
                refresh.run(options)
            after = json.loads(path.read_text())
            self.assertEqual(after['items'],[old])
            gh = next(i for i in after['feeds'] if i['id'] == 'github-ai')
            self.assertEqual(gh['lastSuccess'],date)
            self.assertEqual(gh['status'],'inconclusive')

    def test_xml_is_bounded_to_official_hosts_and_hf_editorial(self):
        def feed(*links):
            items = ''.join('<item><title>Atlas test</title><link>'+u+'</link><pubDate>Mon, 9 Feb 2026 12:00:00 GMT</pubDate></item>' for u in links)
            return ('<rss><channel>'+items+'</channel></rss>').encode()
        parsed = refresh.parse_feed('huggingface', feed('https://huggingface.co/blog/official',
            'https://huggingface.co/blog/community/submission','https://example.com/untrusted'))
        self.assertEqual([i['url'] for i in parsed],['https://huggingface.co/blog/official'])
        with self.assertRaises(ValueError):
            refresh.parse_feed('huggingface', b'<!DOCTYPE rss [<!ENTITY sample "x">]><rss/>')

    def test_source_change_requires_manual_price_verification(self):
        source = ('chatgpt','https://example.com/pricing')
        def check(html, previous):
            with patch.object(refresh, 'allow_fetch', return_value=True), patch.object(refresh, 'fetch',
                  return_value=(html.encode(),200,{'Content-Type':'text/html'})):
                return refresh.check_price(source, previous)
        first = check('<p>$20 per month</p>', None)
        same = check('<script>$29</script><p>USD 20 per month</p>', first)
        changed = check('<p>$25 per month</p>', same)
        absent = check('<p>See checkout</p>', changed)
        self.assertEqual([first['status'],same['status'],changed['status'],absent['status']],
                         ['sample-created','sample-unchanged','source-changed','manual-review'])
        self.assertEqual(changed['fingerprint'],absent['fingerprint'])
        self.assertNotIn('verified',changed)

    def test_rotations_and_catalog_validation(self):
        picked = refresh.rotating({'used':'a','new':'b','old':'c'},{
            'used':{'checkedAt':'2026-11-10'},'old':{'checkedAt':'2026-11-09'}},2)
        self.assertEqual(picked,[('new','b'),('old','c')])
        for unsafe in ('javascript:alert(1)','https://localhost/admin','https://127.0.0.1/a','https://user@www.example.org/'):
            self.assertFalse(refresh.public_url(unsafe))
        for candidate in ([],[{'id':'x'}]):
            with self.assertRaises(ValueError):
                refresh.valid_catalog(candidate)

if __name__ == '__main__':
    unittest.main()
