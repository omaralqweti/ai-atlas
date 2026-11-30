#!/usr/bin/env python3
"""Build shareable, bilingual static Atlas pages using the standard library."""

import hashlib
import argparse
import base64
from collections import defaultdict
from html import escape
import json
from pathlib import Path
import re
import shutil
from urllib.parse import quote, urljoin

from refresh import ROOT, SITE, public_url, valid_catalog


LANGS = ('ar', 'en')
WEB_EXT = {'.js', '.mjs', '.css', '.png', '.ico', '.webp', '.jpg', '.jpeg', '.svg', '.avif',
           '.woff', '.woff2', '.webmanifest', '.wasm'}
PUBLIC_JSON = {'tools.json', 'facts.json', 'radar.json'}
ASSET_DIRS = ('assets', 'vendor', 'icons', 'images', 'fonts')
# Static pages do not depend on external fonts, scripts, or a database connection.
CSS = """
:root{color-scheme:light dark;--bg:#0a111b;--surface:#122433;--ink:#f3f8fc;--muted:#b5c7d1;--line:#334956;--link:#8aedd0;--button:#a5efd8;--button-text:#0a2720}
@media(prefers-color-scheme:light){:root{--bg:#f5f8f7;--surface:#fff;--ink:#132b27;--muted:#455e58;--line:#c3d6cf;--link:#155d4d;--button:#155d4d;--button-text:#fff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:1rem/1.7 system-ui,sans-serif}header,main,footer{width:min(72rem,100%);margin:auto;padding:1.15rem clamp(1rem,4vw,2.5rem)}header,nav,.actions{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid var(--line)}header strong{letter-spacing:.14em}main{min-height:70vh}a{color:var(--link);text-underline-offset:.18em;overflow-wrap:anywhere}a:focus-visible{outline:3px solid var(--link);outline-offset:3px}nav a,.actions a,.card a{display:inline-flex;align-items:center;min-height:44px}.crumbs{font-size:.94rem;color:var(--muted)}h1{margin:.45em 0 .2em;font-size:clamp(2.2rem,5.4vw,4.3rem);line-height:1.2;overflow-wrap:anywhere}h2{font-size:1.4rem;margin-top:2rem}p,dd,li{max-width:78ch}ul{padding-inline-start:1.4rem}.cards{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,14rem),1fr));gap:.8rem}.card{border:1px solid var(--line);background:var(--surface);padding:.8rem 1rem;border-radius:.7rem}.card small{display:block;color:var(--muted)}.button{background:var(--button);color:var(--button-text);font-weight:600;text-decoration:none;padding:.4rem 1rem;border-radius:.6rem}.facts{padding:0;list-style:none}.facts>li{margin:.6em 0}.aside{color:var(--muted)}.price-title{display:block}.skip{position:absolute;inset-inline-start:0;top:-4rem}.skip:focus{top:0;background:var(--bg);padding:.5rem}footer{border-top:1px solid var(--line);margin-top:2rem}.source{font-size:.94em}li p{margin:.15rem 0}
"""
FACTS = {
    'arabic': ('العربية', 'Arabic'), 'offline': ('دون اتصال', 'Offline use'),
    'openSource': ('المصدر المفتوح', 'Open source'), 'noCard': ('البطاقة البنكية', 'Payment card'),
    'noSignup': ('التسجيل', 'Account'), 'privacy': ('الخصوصية', 'Privacy'),
    'education': ('التعليم', 'Education'), 'usage': ('الاستخدام', 'Usage'),
    'region': ('التوفر الجغرافي', 'Availability'), 'commercial': ('الاستخدام التجاري', 'Commercial use'),
    'api': ('واجهة البرمجة', 'API'), 'export': ('التصدير', 'Export'), 'status': ('حالة الأداة', 'Status'),
    'fullyFree': ('التكلفة', 'Cost'),
}


def l(lang, ar, en):
    return ar if lang == 'ar' else en


def esc(s):
    return escape(str(s), quote=True)


def json_html(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def slug(category):
    result = re.sub(r'[^a-z0-9]+', '-', category.lower()).strip('-')
    if not result:
        raise ValueError('Category requires a usable slug')
    return result


def path_for(lang, section='', key=''):
    return '/'.join(q for q in (lang, section, key) if q) + '/'


def write_page(folder, route, title, lang, text, body, breadcrumbs, data):
    other = 'ar' if lang == 'en' else 'en'
    rest = route.split('/', 1)[1]
    alt = {tag: urljoin(SITE, tag + '/' + rest) for tag in LANGS}
    loc = alt[lang]
    links = ''.join(f'<link rel="alternate" hreflang="{tag}" href="{esc(url)}">' for tag, url in alt.items())
    region = l(lang, 'ar_OM', 'en_US')
    label = l(lang, 'دليل الأدوات', 'Tool directory')
    to_contents = l(lang, 'انتقل إلى المحتوى', 'Skip to content')
    other_label = l(lang, 'English', 'العربية')
    crumbs = ' <span aria-hidden="true">/</span> '.join(
        f'<a href="{esc(url)}">{esc(name)}</a>' if i < len(breadcrumbs) - 1
        else f'<span aria-current="page">{esc(name)}</span>'
        for i, (name, url) in enumerate(breadcrumbs))
    graph = [
        {'@type': 'WebPage', '@id': loc + '#page', 'url': loc, 'name': title, 'description': text,
         'inLanguage': lang, 'isPartOf': {'@type': 'WebSite', 'name': 'AI Atlas', 'url': SITE}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': name, 'item': url}
            for i, (name, url) in enumerate(breadcrumbs)]}, *data]
    html = f"""<!doctype html><html lang="{lang}" dir="{l(lang, 'rtl','ltr')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)}</title>
<meta name="description" content="{esc(text)}"><link rel="canonical" href="{esc(loc)}">
{links}<link rel="alternate" hreflang="x-default" href="{esc(alt['ar'])}">
<meta property="og:type" content="website"><meta property="og:site_name" content="AI Atlas"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(text)}"><meta property="og:url" content="{esc(loc)}"><meta property="og:locale" content="{region}">
<meta name="twitter:card" content="summary"><meta name="theme-color" content="#11243a"><link rel="icon" href="{urljoin(SITE, 'atlas-site-icon.png')}"><meta property="og:image" content="{urljoin(SITE, 'atlas-site-icon.png')}"><link rel="stylesheet" href="{urljoin(SITE, 'atlas-catalog.css')}">
<script type="application/ld+json">{json_html({'@context': 'https://schema.org', '@graph': graph})}</script>
</head><body><a class="skip" href="#main">{to_contents}</a><header><a href="{SITE}" translate="no"><strong>AI ATLAS</strong></a><nav><a href="{urljoin(SITE, lang + '/')}">{label}</a><a href="{alt[other]}" lang="{other}" hreflang="{other}">{other_label}</a></nav></header><main id="main"><nav class="crumbs" aria-label="{l(lang, 'مسار الصفحة','Breadcrumb')}">{crumbs}</nav>{body}</main><footer><a href="{SITE}">{l(lang,'افتح أطلس التفاعلي','Open the interactive Atlas directory')}</a></footer></body></html>"""
    # Same-origin page links must work at localhost, in a Pages preview and at the public subpath.
    # Canonical, alternate <link>, Open Graph and JSON-LD intentionally remain absolute.
    head, sep, page_body = html.partition('</head>')
    back = '../' * len(route.strip('/').split('/'))
    for asset in ('atlas-catalog.css', 'atlas-site-icon.png'):
        head = head.replace(f'href="{SITE}{asset}"', f'href="{back}{asset}"')
    page_body = page_body.replace('href="' + SITE, 'href="' + back)
    dest = folder / route / 'index.html'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(head + sep + page_body, encoding='utf-8')


def source_link(entry, row, lang):
    urls = entry.get('sources', [])
    i = row.get('source')
    if type(i) is not int or i < 0 or i >= len(urls) or not public_url(urls[i]):
        return ''
    return f'<a class="source" href="{esc(urls[i])}" rel="external">{l(lang, "المصدر الرسمي", "Official source")}</a>'


def localized(value, lang):
    return value[0 if lang == 'ar' else 1] if isinstance(value, list) and len(value) == 2 else ''


def facts_html(entry, checked, currency, lang):
    rows = []
    for plan in entry.get('plans', []):
        source = source_link(entry, plan, lang)
        if not source:
            continue
        label = plan.get('name', '')
        cost = []
        if plan.get('free') is True:
            cost.append(l(lang, 'خطة مجانية', 'Free plan'))
        names = {'monthly': l(lang, 'شهريًا', 'per month'), 'annual': l(lang, 'إجمالي السنة', 'annual total'),
                 'annualMonthly': l(lang, 'شهريًا عند الدفع السنوي', 'per month billed annually'),
                 'oneTime': l(lang, 'دفعة واحدة', 'one-time')}
        for field, suffix in names.items():
            value = plan.get(field)
            if type(value) in (int, float) and value >= 0:
                cost.append(f'<bdi>{value:g} {esc(currency)}</bdi> {suffix}')
        note = localized(plan.get('limit'), lang)
        rows.append(f'<li class="card"><b class="price-title" dir="auto">{esc(label)}</b>'
                    + ' · '.join(cost) + (f'<p>{esc(note)}</p>' if note else '') + ' ' + source + '</li>')
    result = ''
    if rows:
        result += (f'<h2>{l(lang, "الأسعار والخطط الموثقة","Documented prices and plans")}</h2>'
                   f'<p class="aside">{l(lang,"تاريخ مراجعة المصادر","Sources reviewed")} <time>{esc(checked)}</time></p>'
                   + '<ul class="cards">' + ''.join(rows) + '</ul>')
    parts = []
    for fact in entry.get('facts', []):
        source, text = source_link(entry, fact, lang), localized(fact.get('text'), lang)
        if not source or not text:
            continue
        name = localized(list(FACTS.get(fact.get('key'), ('المعلومة', 'Detail'))), lang)
        parts.append(f'<li><strong>{esc(name)}</strong> — {esc(text)} {source}</li>')
    if parts:
        result += f'<h2>{l(lang, "تفاصيل الأداة", "Tool details")}</h2><ul class="facts">' + ''.join(parts) + '</ul>'
    if not rows:
        result += f'<p>{l(lang,"أسعار هذه الأداة قيد التحقق. راجع الموقع الرسمي للاطلاع على خططها.","Atlas has not verified this tool’s prices. Check available plans on the official website.")}</p>'
    return result


def focus_map():
    # The directory already maintains canonical Arabic translations of its focus labels.
    text = (ROOT / 'app.js').read_text()
    start = re.search(r'\btoolFocus\s*=\s*new Map\(\s*(?=\[)', text)
    if not start:
        return {}
    return dict(json.JSONDecoder().raw_decode(text[start.end():])[0])


def asset_files(out):
    for item in ROOT.iterdir():
        if item.is_symlink() or not item.is_file() or item.name.startswith('.'):
            continue
        if item.name in PUBLIC_JSON or item.suffix.lower() in WEB_EXT or item.name in ('index.html','404.html','CNAME'):
            shutil.copyfile(item, out / item.name)
    for name in ASSET_DIRS:
        folder = ROOT / name
        if not folder.is_dir() or folder.is_symlink():
            continue
        for item in folder.rglob('*'):
            if (not item.is_file() or item.is_symlink() or item.suffix.lower() not in WEB_EXT
                    or any(p.startswith('.') for p in item.relative_to(ROOT).parts)):
                continue
            dest = out / item.relative_to(ROOT)
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(item, dest)
    manifest = json.loads((out / 'manifest.webmanifest').read_text())
    for icon in sorted(manifest['icons'], key=lambda i: i['sizes'], reverse=True):
        source = icon['src']
        if source.startswith('data:image/png;base64,'):
            raw = base64.b64decode(source.split(',', 1)[1], validate=True)
        else:
            file = out / source.removeprefix('/ai-atlas/').removeprefix('./')
            if not file.is_file() or not file.resolve().is_relative_to(out):
                continue
            raw = file.read_bytes()
        if raw.startswith(b'\x89PNG\r\n\x1a\n') and len(raw) <= 1_000_000:
            (out / 'atlas-site-icon.png').write_bytes(raw)
            break
    if not (out / 'atlas-site-icon.png').is_file():
        raise ValueError('Manifest has no public PNG icon')
    (out / 'atlas-catalog.css').write_text(CSS.strip() + '\n')


def build(output, catalog, radar):
    output = output.resolve()
    if output.exists() and any(output.iterdir()):
        raise ValueError('Choose an empty build output directory')
    output.mkdir(exist_ok=True, parents=True)
    asset_files(output)
    tools = valid_catalog(json.loads(catalog.read_text()))
    (output / 'tools.json').write_text(json.dumps(tools, ensure_ascii=False, indent=2) + '\n')
    if radar:
        if json.loads(radar.read_text()).get('version') != 1:
            raise ValueError('Unexpected feed schema')
        shutil.copyfile(radar, output / 'radar.json')
    facts_path = ROOT / 'facts.json'
    facts = json.loads(facts_path.read_text()) if facts_path.is_file() else {}
    translations = focus_map()
    groups, routes = defaultdict(list), []
    for tool in tools:
        groups[tool['category']].append(tool)
    cat_keys = {c: slug(c) for c in groups}
    if len(set(cat_keys.values())) != len(groups):
        raise ValueError('Duplicate category slug')

    def focus(tool, lang):
        return translations.get(tool['focus'], tool['focus']) if lang == 'ar' else tool['focus']

    def tool_card(tool, lang):
        link = urljoin(SITE, path_for(lang, 'tools', tool['id']))
        return (f'<li class="card"><a href="{link}" dir="auto">{esc(tool["name"])}</a>'
                f'<small>{esc(focus(tool, lang))}</small></li>')

    for lang in LANGS:
        directory = l(lang, 'دليل أدوات الذكاء الاصطناعي', 'AI tool directory')
        home = urljoin(SITE, path_for(lang))
        root_crumb = [(directory, home)]
        categories, counts = [], []
        for category in sorted(groups):
            group = sorted(groups[category], key=lambda t: t['name'].casefold())
            name = l(lang, group[0]['category_ar'], category)
            route = path_for(lang, 'categories', cat_keys[category])
            cat_url = urljoin(SITE, route)
            count = l(lang, f'عدد الأدوات في الدليل {len(group)}', f'{len(group)} tools in the directory')
            categories.append(f'<li class="card"><a href="{cat_url}">{esc(name)}</a><small>{count}</small></li>')
            counts.append({'@type': 'ListItem','position':len(counts)+1,'name':name,'url':cat_url})
            cat_crumb = root_crumb + [(name, cat_url)]
            cat_description = l(lang, f'تصفح أدوات {name} في أطلس بحسب طبيعة مهمتك، مع صفحات الاستخدامات والمصادر.',
                                f'Explore {name.lower()} tools in Atlas by task, with use cases and official sources.')
            write_page(output, route, name + ' | AI Atlas', lang, cat_description,
                       f'<h1>{esc(name)}</h1><p>{esc(count)}</p><ul class="cards">'
                       + ''.join(tool_card(t, lang) for t in group) + '</ul>',
                       cat_crumb, [{'@type':'ItemList','itemListElement':[
                           {'@type':'ListItem','position':i+1,'name':t['name'],
                            'url':urljoin(SITE,path_for(lang,'tools',t['id']))} for i,t in enumerate(group)]}])
            routes.append(route)
            for tool in group:
                route = path_for(lang, 'tools', tool['id'])
                loc = urljoin(SITE, route)
                term, title = focus(tool, lang), tool['name']
                description=l(lang, f'{title} في مجال {name}. اكتشف استخدامه في {term} وراجع موقعه الرسمي.',
                              f'{title} is listed for {term.lower()} in {name.lower()}. Explore its purpose and official website.')
                interactive = SITE + '?tool=' + quote(tool['id'])
                body = (f'<h1 dir="auto">{esc(title)}</h1><p>{esc(description)}</p><div class="actions">'
                        f'<a class="button" href="{esc(tool["url"])}" rel="external">{l(lang,"زيارة الموقع الرسمي","Visit official website")}</a>'
                        f'<a href="{interactive}">{l(lang,"المفضلة والمقارنة والمراجعات","Favorites, comparison and reviews")}</a></div>'
                        + facts_html(facts.get('tools',{}).get(tool['id'],{}), facts.get('checked',''), facts.get('currency','USD'),lang))
                related = [t for t in group if t['id'] != tool['id']][:4]
                if related:
                    body += (f'<h2>{l(lang,"أدوات أخرى في المجال","More tools in this category")}</h2><ul class="cards">'
                             + ''.join(tool_card(t, lang) for t in related) + '</ul>')
                write_page(output, route, title + ' | AI Atlas', lang, description, body,
                           cat_crumb + [(title,loc)], [{'@type':'SoftwareApplication','name':title,'url':tool['url'],
                                                        'applicationCategory':category,'description':description}])
                routes.append(route)
        desc=l(lang, 'اعثر على أداة ذكاء اصطناعي بحسب المجال والاستخدام، وراجع المصادر الرسمية قبل الاختيار.',
               'Discover AI tools by category and use case, then check official sources before choosing.')
        body = f'<h1>{esc(directory)}</h1><p>{esc(desc)}</p><ul class="cards">' + ''.join(categories) + '</ul>'
        write_page(output, path_for(lang), directory + ' | AI Atlas', lang, desc, body, root_crumb,
                   [{'@type':'ItemList','itemListElement':counts}])
        routes.append(path_for(lang))

    index = output / 'index.html'
    source = index.read_text()
    if 'data-atlas-static-directory' not in source:
        nav = ('<nav data-atlas-static-directory aria-label="الدليل حسب اللغة"><a href="ar/" lang="ar">دليل الأدوات</a>'
               ' <a href="en/" hreflang="en" lang="en">Tool directory</a></nav>')
        source = source.replace('</footer>', nav + '</footer>', 1)
    if 'property="og:title"' not in source:
        source=source.replace('</head>', '<meta property="og:title" content="AI Atlas | أطلس"><meta property="og:type" content="website">'
            '<meta property="og:description" content="دليل اكتشاف أدوات الذكاء الاصطناعي ومقارنتها"><meta property="og:url" content="'+SITE+
            '"><meta property="og:image" content="'+SITE+'atlas-site-icon.png"><script type="application/ld+json">'+json_html(
            {'@context':'https://schema.org','@type':'WebSite','name':'AI Atlas','url':SITE,'inLanguage':['ar','en']})+'</script></head>',1)
    index.write_text(source)
    urls = ''.join(f'<url><loc>{esc(urljoin(SITE, p))}</loc></url>' for p in ['', *sorted(routes)])
    (output / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                                      + urls + '</urlset>\n')
    (output / 'robots.txt').write_text('User-agent: *\nAllow: /ai-atlas/\nSitemap: ' + SITE + 'sitemap.xml\n')
    (output / '.nojekyll').write_text('')
    worker = output / 'sw.js'
    if worker.is_file():
        digest = hashlib.sha256()
        for asset in sorted(output.iterdir()):
            if asset.is_file() and asset.name != 'sw.js' and asset.suffix in ('.js', '.html', '.json', '.css', '.webmanifest'):
                digest.update(asset.name.encode())
                digest.update(asset.read_bytes())
        version = 'atlas-public-' + digest.hexdigest()[:16]
        worker.write_text(re.sub(r"const version = 'atlas-public-[^']+';", f"const version = '{version}';", worker.read_text(), count=1))
    print(f'Built home + {len(routes)} bilingual directory, category and tool pages ({len(tools)} tools).')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / '_site')
    parser.add_argument('--catalog', type=Path, default=ROOT / 'tools.json')
    parser.add_argument('--radar', type=Path)
    args = parser.parse_args()
    build(args.output, args.catalog, args.radar)
