#!/usr/bin/env python3
"""Refresh public Atlas feed headlines, a bounded link sample, and price-source signals."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from hashlib import sha256
from html import unescape
from html.parser import HTMLParser
import ipaddress
import json
from pathlib import Path
import re
from urllib import error, parse, request, robotparser
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://omaralqweti.github.io/ai-atlas/'
AGENT = 'AIAtlasCatalog/1.0 (+' + SITE + ')'
FEEDS = {
    'google-ai': ('Google AI', 'https://blog.google/innovation-and-ai/technology/ai/rss/'),
    'github-ai': ('GitHub AI & ML', 'https://github.blog/ai-and-ml/feed/'),
    'huggingface': ('Hugging Face', 'https://huggingface.co/blog/feed.xml'),
}
PER_FEED = 5
LINK_LIMIT = 20
PRICE_LIMIT = 6
SOURCE_LIMIT = 3_000_000
FIELDS = ('id', 'name', 'url', 'category', 'category_ar', 'focus', 'description_ar', 'pricing')
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')


def now():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def public_url(value):
    if not isinstance(value, str) or len(value) > 2048:
        return False
    try:
        u = parse.urlsplit(value)
        host = u.hostname or ''
        port = u.port
    except ValueError:
        return False
    if (u.scheme != 'https' or u.username or u.password or port not in (None, 443)
            or '.' not in host or not re.fullmatch(r'[a-z0-9.-]+', host)
            or host.endswith(('.internal', '.local', '.localhost')) or
            any(c.isspace() or ord(c) < 32 for c in value)):
        return False
    try:
        ipaddress.ip_address(host)
        return False
    except ValueError:
        return True


def host_of(url):
    return parse.urlsplit(url).hostname.removeprefix('www.')


class OutsideHost(ValueError):
    pass


class SameHostRedirects(request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not public_url(newurl) or host_of(req.full_url) != host_of(newurl):
            raise OutsideHost('Redirect to another host requires editorial review')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, *, method='GET', limit=512_000, headers=None):
    if not public_url(url):
        raise ValueError('Expected a public HTTPS URL')
    opts = {'User-Agent': AGENT, 'Accept-Encoding': 'identity', **(headers or {})}
    req = request.Request(url, method=method, headers=opts)
    with request.build_opener(SameHostRedirects()).open(req, timeout=7) as res:
        data = b'' if method == 'HEAD' else res.read(limit + 1)
        if len(data) > limit:
            raise ValueError('Response exceeded the byte budget')
        return data, res.status, res.headers


def instant(raw):
    try:
        d = datetime.fromisoformat(raw.replace('Z', '+00:00'))
    except (TypeError, ValueError, AttributeError):
        try:
            d = parsedate_to_datetime(raw)
        except (ValueError, TypeError, AttributeError, OverflowError):
            return None
    return d.astimezone(timezone.utc).replace(microsecond=0).isoformat() if d and d.tzinfo else None


def feed_item(source, title, url, date):
    if source not in FEEDS or not public_url(url) or host_of(url) != host_of(FEEDS[source][1]):
        return None
    if source == 'huggingface' and not re.fullmatch(r'/blog/[\w-]+/?', parse.urlsplit(url).path):
        return None  # Organization or community posts have their own additional path segment.
    date = instant(date)
    if not date or not isinstance(title, str):
        return None
    title = ' '.join(unescape(title).split())
    if not title or len(title) > 350:
        return None
    url = parse.urldefrag(url)[0]
    return {'id': sha256(url.encode()).hexdigest()[:20], 'source': source, 'title': title,
            'url': url, 'published': date}


def parse_feed(source, xml):
    if b'<!DOCTYPE' in xml.upper() or b'<!ENTITY' in xml.upper():
        raise ValueError('Unsupported XML declaration')
    root = ET.fromstring(xml)
    items = []
    for item in root.findall('./channel/item'):
        entry = feed_item(source, item.findtext('title'), item.findtext('link'), item.findtext('pubDate'))
        if entry:
            items.append(entry)
    unique = {x['id']: x for x in items}
    if not unique:
        raise ValueError('No usable feed items')
    return sorted(unique.values(), key=lambda i: i['published'], reverse=True)[:PER_FEED]


def valid_catalog(rows):
    if not isinstance(rows, list) or not 0 < len(rows) <= 2_000:
        raise ValueError('Catalog has no usable rows or exceeds its limit')
    clean, seen = [], set()
    for row in rows:
        if not isinstance(row, dict) or not all(isinstance(row.get(k), str) for k in FIELDS):
            raise ValueError('Catalog has an incomplete record')
        item = {k: row[k].strip() for k in FIELDS}
        if (not SLUG.fullmatch(item['id']) or item['id'] in seen or not public_url(item['url'])
                or not item['name'] or not item['category'] or not item['category_ar']
                or any(len(v) > 2400 for v in item.values())):
            raise ValueError('Invalid or repeated catalog entry')
        seen.add(item['id'])
        clean.append(item)
    return clean


def public_catalog():
    # The browser only needs a public publishable key. No other key type is accepted here.
    config = (ROOT / 'config.js').read_text()
    project = re.search(r"""\burl\s*:\s*['"](https://[a-z0-9]+\.supabase\.co)['"]""", config)
    public_key = re.search(r"""\banonKey\s*:\s*['"](sb_publishable_[A-Za-z0-9_-]+)['"]""", config)
    if not project or not public_key:
        raise ValueError('Public catalog configuration unavailable')
    request_url = project[1] + '/rest/v1/tools?' + parse.urlencode(
        {'select': ','.join(FIELDS), 'order': 'id.asc'})
    body, _, header = fetch(request_url, limit=2_000_000, headers={
        'apikey': public_key[1], 'Accept': 'application/json', 'Prefer': 'count=exact', 'Range': '0-1999'})
    rows = json.loads(body)
    count = header.get('Content-Range', '').split('/')[-1]
    if not count.isdigit() or not isinstance(rows, list) or int(count) != len(rows):
        raise ValueError('Public snapshot is incomplete')
    return valid_catalog(rows)


def report_status(exc):
    if isinstance(exc, OutsideHost):
        return 'redirect-review'
    if isinstance(exc, error.HTTPError):
        if exc.code in (404, 410):
            return 'http-' + str(exc.code)
        if exc.code in (401, 403, 429):
            return 'restricted'
    return 'inconclusive'


def check_link(item):
    key, url = item
    entry = {'tool': key, 'url': url, 'checkedAt': now()}
    try:
        try:
            _, code, _ = fetch(url, method='HEAD')
        except error.HTTPError as exc:
            if exc.code != 405:
                raise
            # Read only the HTTP response headers when HEAD is not implemented.
            req = request.Request(url, headers={'User-Agent': AGENT, 'Range': 'bytes=0-0'})
            with request.build_opener(SameHostRedirects()).open(req, timeout=7) as res:
                code = res.status
        entry.update(status='reachable', http=code)
    except (ValueError, OSError) as exc:
        entry['status'] = report_status(exc)
        if isinstance(exc, error.HTTPError):
            entry['http'] = exc.code
    return entry


class PageText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip = None
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if self.skip is None and tag in ('script', 'style', 'template', 'noscript', 'svg'):
            self.skip = tag

    def handle_endtag(self, tag):
        if self.skip == tag:
            self.skip = None

    def handle_data(self, data):
        if self.skip is None:
            self.parts.append(data)


def allow_fetch(url):
    root = parse.urlsplit(url)
    robots = parse.urlunsplit((root.scheme, root.netloc, '/robots.txt', '', ''))
    try:
        raw, _, _ = fetch(robots, limit=160_000)
    except error.HTTPError as exc:
        if exc.code in (404, 410):
            return True
        raise
    parser = robotparser.RobotFileParser()
    parser.parse(raw.decode('utf-8', errors='replace').splitlines())
    return parser.can_fetch('AIAtlasCatalog', url)


def check_price(source, previous):
    key, url = source
    row = {'tool': key, 'url': url, 'checkedAt': now()}
    try:
        if not allow_fetch(url):
            row['status'] = 'robots-restricted'
            return keep_previous_signature(row, previous)
        body, _, headers = fetch(url, limit=1_200_000)
        if 'html' not in headers.get('Content-Type', '').lower():
            raise ValueError('Unrecognized source format')
        page = PageText()
        page.feed(body.decode('utf-8', errors='replace'))
        tokens = re.findall(r'(?:\$|USD\s*)\s*(?:\d{1,5}(?:,\d{3})*(?:\.\d{1,2})?)',
                            ' '.join(page.parts), flags=re.I)
        numbers = sorted({re.sub(r'[^\d.]', '', t) for t in tokens})
        if not numbers:
            row['status'] = 'manual-review'
            return keep_previous_signature(row, previous)
        row['fingerprint'] = sha256('|'.join(numbers).encode()).hexdigest()
        row['sampledAt'] = row['checkedAt']
        old = (previous or {}).get('fingerprint')
        row['status'] = 'source-changed' if old and old != row['fingerprint'] else (
            'sample-unchanged' if old else 'sample-created')
        if row['status'] == 'source-changed':
            row['lastChangeObserved'] = row['sampledAt']
        elif previous and previous.get('lastChangeObserved'):
            row['lastChangeObserved'] = previous['lastChangeObserved']
    except (ValueError, OSError) as exc:
        row['status'] = report_status(exc)
        return keep_previous_signature(row, previous)
    return row


def keep_previous_signature(row, previous):
    for field in ('fingerprint', 'sampledAt', 'lastChangeObserved'):
        if previous and field in previous:
            row[field] = previous[field]
    return row


def price_sources():
    source = ROOT / 'facts.json'
    if not source.exists():
        return {}
    facts = json.loads(source.read_text())
    sources = {}
    for key, entry in facts.get('tools', {}).items():
        urls = entry.get('sources', [])
        for plan in entry.get('plans', []):
            index = plan.get('source')
            if type(index) is int and 0 <= index < len(urls) and public_url(urls[index]):
                sources[key] = urls[index]
                break
    return sources


def get_json(url):
    data, _, _ = fetch(url, limit=1_500_000, headers={'Accept': 'application/json'})
    return json.loads(data)


def load_snapshot(path, previous):
    old = json.loads(path.read_text()) if path.exists() else {}
    if previous:
        try:
            live = get_json(SITE + 'radar.json')
            if (isinstance(live, dict) and live.get('version') == 1 and
                    (live.get('updatedAt') or '') > (old.get('updatedAt') or '')):
                old = live
        except (ValueError, OSError):
            print('Previous published Radar unavailable; keeping the checked-in snapshot.')
    return old


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    staged = path.with_suffix(path.suffix + '.tmp')
    staged.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    staged.replace(path)


def rotating(candidates, previous, limit):
    # Oldest check first means a failed workflow or a changed catalog never skips a whole rotation.
    return sorted(candidates.items(), key=lambda p: (previous.get(p[0], {}).get('checkedAt', ''), p[0]))[:limit]


def run(args):
    current = load_snapshot(args.radar, args.previous)
    previous_feeds = {x['id']: x for x in current.get('feeds', []) if isinstance(x, dict) and x.get('id') in FEEDS}
    old_items = {}
    for old in current.get('items', []):
        if not isinstance(old, dict):
            continue
        item = feed_item(old.get('source'), old.get('title'), old.get('url'), old.get('published'))
        if item:
            old_items.setdefault(item['source'], []).append(item)
    feeds, items = [], []
    for source, (name, url) in FEEDS.items():
        previous = previous_feeds.get(source, {})
        feed = {'id': source, 'name': name, 'url': url, 'lastSuccess': previous.get('lastSuccess')}
        selected = sorted(old_items.get(source, []), key=lambda item: item['published'], reverse=True)[:PER_FEED]
        try:
            xml, _, _ = fetch(url, limit=SOURCE_LIMIT)
            fresh = parse_feed(source, xml)
            selected = sorted({i['id']: i for i in selected + fresh}.values(),
                              key=lambda i: i['published'], reverse=True)[:PER_FEED]
            feed.update(status='ok', lastSuccess=now())
        except (ValueError, OSError, ET.ParseError) as exc:
            feed['status'] = report_status(exc)
            print(name + ': feed unavailable; keeping its last checked headlines.')
        feeds.append(feed)
        items.extend(selected)

    catalog = valid_catalog(json.loads((ROOT / 'tools.json').read_text()))
    if args.catalog:
        try:
            catalog = public_catalog()
            print('Read public Supabase catalog:', len(catalog))
        except (ValueError, OSError):
            if args.previous:
                try:
                    catalog = valid_catalog(get_json(SITE + 'tools.json'))
                    print('Using previous published catalog:', len(catalog))
                except (ValueError, OSError):
                    print('Using checked-in catalog snapshot.')
            else:
                print('Using checked-in catalog snapshot.')
        write_json(args.catalog, catalog)

    checks = current.get('checks', {})
    links = {i['id']: i['url'] for i in catalog}
    prices = price_sources()
    def history(rows, candidates):
        return {i['tool']: i for i in rows if isinstance(i, dict)
                and i.get('tool') in candidates and i.get('url') == candidates.get(i.get('tool'))}
    previous_links = history(checks.get('links', []), links)
    previous_prices = history(checks.get('prices', []), prices)
    if args.check or getattr(args, 'initial_audit', False):
        if getattr(args, 'initial_audit', False):
            # One launch pass over previously unchecked sources. The scheduled budget stays small.
            link_jobs = [(k, v) for k, v in sorted(links.items()) if k not in previous_links][:200]
            price_jobs = [(k, v) for k, v in sorted(prices.items()) if k not in previous_prices][:60]
        else:
            link_jobs = rotating(links, previous_links, LINK_LIMIT)
            price_jobs = rotating(prices, previous_prices, PRICE_LIMIT)
        with ThreadPoolExecutor(max_workers=3) as workers:
            for checked in workers.map(check_link, link_jobs):
                previous_links[checked['tool']] = checked
            for checked in workers.map(lambda p: check_price(p, previous_prices.get(p[0])), price_jobs):
                previous_prices[checked['tool']] = checked
        checks['checkedAt'] = now()
    checks.update(links=sorted(previous_links.values(), key=lambda i: i['tool']),
                  prices=sorted(previous_prices.values(), key=lambda i: i['tool']))
    checks.setdefault('checkedAt', None)
    items.sort(key=lambda i: i['published'], reverse=True)
    output = {'version': 1, 'updatedAt': now(), 'feeds': feeds, 'items': items, 'checks': checks}
    write_json(args.radar, output)
    print(f'{len(items)} headlines, {len(previous_links)} tool links and {len(previous_prices)} price sources recorded.')
    for row in previous_links.values():
        if row['status'] in ('http-404', 'http-410', 'redirect-review'):
            print(f"Link review: {row['tool']} ({row['status']})")
    for row in previous_prices.values():
        if row['status'] == 'source-changed':
            print('Official source changed; manual verification required:', row['tool'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--radar', type=Path, default=ROOT / 'radar.json')
    parser.add_argument('--previous', action='store_true', help='Preserve latest previous published observations.')
    parser.add_argument('--check', action='store_true', help='Check at most 20 tool links and six price pages.')
    parser.add_argument('--initial-audit', action='store_true', help='One-time check of previously unchecked links (max 200) and price sources (max 60).')
    parser.add_argument('--catalog', type=Path, help='Write a public catalog snapshot suitable for this build.')
    run(parser.parse_args())
