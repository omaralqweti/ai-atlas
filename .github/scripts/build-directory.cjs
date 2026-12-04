'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { atlasPricing } = require('../../catalog-facts.js');
const tools = require('../../tools.json');
const previews = require('../../assets/previews/manifest.json');

const root = path.resolve(__dirname, '../..');
const origin = 'https://omaralqweti.github.io/ai-atlas/';
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const encode = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const languages = ['ar', 'en'];
const trialExamples = {
  Chat: ['اطلب تحويل فقرة قصيرة إلى ثلاثة أسئلة للمراجعة. قارن الإجابات بالنص الأصلي.',
    'Ask for three review questions from a short passage. Check the answers against the original passage.'],
  Research: ['ابحث عن مصدرين لسؤال محدد. افتح المصدرين وتأكد من تطابق العنوان والسنة مع النتائج.',
    'Search for two sources on a narrow question. Open both and verify the titles and dates.'],
  Images: ['اكتب وصفًا لمشهد واحد. غيّر تفصيلًا واحدًا في الوصف وقارن النتيجتين.',
    'Describe one scene. Change one detail in the description and compare the outputs.'],
  Video: ['ابدأ بمقطع قصير أو صورة تملك حق استخدامها. اختبر ثبات الحركة وجودة التصدير على هاتفك.',
    'Start with a short clip or an image you have permission to use. Check motion consistency and playback on your phone.'],
  Code: ['جرّب مهمة معزولة مثل تنسيق تاريخ. اختبر النتيجة مع قيمة صحيحة ومدخل فارغ.',
    'Try an isolated task such as formatting a date. Test a valid value and an empty input.'],
  Writing: ['اكتب فقرة قصيرة وحدد الجمهور والنبرة. راجع ما إذا حافظت الصياغة على المعنى والمعلومات.',
    'Provide a short paragraph with an audience and tone. Check the revision for changes to meaning and facts.'],
  Audio: ['جرّب عينة صوتية قصيرة تملك حق استخدامها. استمع للأصل وللنتيجة بسماعتين أو جهازين.',
    'Try a short audio sample you have permission to use. Compare the source and output across two listening devices.'],
  Design: ['صمّم صفحة أو شريحة واحدة. افحص قراءة العناوين والنصوص عند عرضها على شاشة صغيرة.',
    'Design a single page or slide. Check title and body legibility on a small screen.'],
  Productivity: ['جرّب مهمة تجريبية بتاريخ تسليم وملاحظتين. تأكد من سهولة العثور عليها وتحديثها.',
    'Create a test task with a due date and two notes. See how easily you can find and update it.'],
  Learning: ['اختر مفهومًا واحدًا. نفّذ تمرينًا قصيرًا ثم راجع تفسير الخطأ في إجابتك.',
    'Choose one concept. Complete a short exercise and review the explanation for any errors.'],
  Data: ['استخدم جدولًا تجريبيًا من خمسة صفوف. قارن مجموع الأداة بمجموع تحسبه بنفسك.',
    'Use a five-row sample table. Compare the tool’s total with a total you calculate yourself.']
};
const generated = new Map();
const categories = new Map();
const ids = new Set();
const websites = new Set();

for (const tool of tools) {
  const website = new URL(tool.url);
  if (!slug.test(tool.id) || ids.has(tool.id) || website.protocol !== 'https:' ||
      website.username || website.password || !tool.name || !tool.focus || !tool.category ||
      !tool.description_ar || !tool.category_ar) {
    throw new Error('Invalid or duplicate tool ' + tool.id);
  }
  website.search = '';
  website.hash = '';
  const websiteKey = website.href.replace(/\/$/, '').replace('://www.', '://');
  if (websites.has(websiteKey)) throw new Error('Duplicate website ' + tool.url);
  websites.add(websiteKey);
  ids.add(tool.id);
  const category = tool.category.toLowerCase();
  if (!slug.test(category)) throw new Error('Invalid category ' + category);
  if (!categories.has(category)) categories.set(category, []);
  categories.get(category).push(tool);
}

for (const id of previews.tools) {
  if (!ids.has(id)) throw new Error('Preview has no tool ' + id);
  const bytes = fs.readFileSync(path.join(root, 'assets', 'previews', id + '.webp'));
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Invalid WebP ' + id);
  }
}

const profile = (lang, id) => lang + '/tools/' + id + '/';
const categoryPage = (lang, category) => lang + '/categories/' + category + '/';
const anchor = (href, title) => '<a href="' + encode(href) + '">' + encode(title) + '</a>';
const list = entries => '<ul>' + entries.map(entry => '<li>' + entry + '</li>').join('') + '</ul>';

function page(lang, address, alternate, title, description, content, structuredData) {
  const ar = lang === 'ar';
  const other = ar ? 'en' : 'ar';
  const json = JSON.stringify(structuredData).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${encode(title)} | AI Atlas</title>
<meta name="description" content="${encode(description)}">
<link rel="canonical" href="${origin + address}">
<link rel="alternate" hreflang="${lang}" href="${origin + address}">
<link rel="alternate" hreflang="${other}" href="${origin + alternate}">
<meta property="og:title" content="${encode(title)} | AI Atlas">
<meta property="og:description" content="${encode(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${origin + address}">
<link rel="stylesheet" href="../../../directory.css?v=3">
<script type="application/ld+json">${json}</script>
</head>
<body><header><nav>${anchor('../../../', 'AI Atlas')} ${anchor('../../../' + alternate, ar ? 'English' : 'العربية')}</nav></header>
<main>${content}</main>
</body></html>
`;
}

for (const lang of languages) {
  const ar = lang === 'ar';
  const other = ar ? 'en' : 'ar';
  for (const [category, group] of categories) {
    const address = categoryPage(lang, category);
    const title = ar ? group[0].category_ar : group[0].category;
    const ordered = [...group].sort((a, b) => a.name.localeCompare(b.name, 'en'));
    generated.set(address + 'index.html', page(lang, address, categoryPage(other, category), title,
      ar ? 'دليل أدوات ' + title + ' في AI Atlas' : 'Browse AI Atlas tools for ' + title,
      '<h1>' + encode(title) + '</h1>' + list(ordered.map(tool => anchor('../../tools/' + tool.id + '/', tool.name))),
      { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, inLanguage: lang, url: origin + address }));

    for (const tool of group) {
      const address = profile(lang, tool.id);
      const description = ar ? tool.description_ar : tool.name + ' · ' + tool.focus + ' · ' + tool.category;
      const pricing = Object.hasOwn(atlasPricing, tool.id) ? atlasPricing[tool.id] : null;
      const related = ordered.filter(candidate => candidate.id !== tool.id)
        .sort((a, b) => Number(b.focus === tool.focus) - Number(a.focus === tool.focus)).slice(0, 4);
      const priceText = pricing ? (ar
        ? `${pricing[3] ? 'خطة مجانية · ' : ''}${pricing[2]} بسعر ${pricing[0]} دولار شهريًا`
        : `${pricing[3] ? 'Free plan · ' : ''}${pricing[2]} at USD ${pricing[0]}/month`) : '';
      const content = `
<p>${anchor('../../categories/' + category + '/', title)}</p>
<h1>${encode(tool.name)}</h1>
<p>${encode(description)}</p>
<section><h2>${ar ? 'الاستخدام الأساسي' : 'Primary use'}</h2><p>${encode(ar ? title + ' · ' + tool.description_ar : tool.focus)}</p></section>
<section><h2>${ar ? 'الخطط والأسعار' : 'Plans and pricing'}</h2>${pricing
  ? '<p>' + encode(priceText) + '</p>' + (pricing[5] ? '<p>' + encode(pricing[ar ? 5 : 6]) + '</p>' : '') +
    '<p>' + anchor(pricing[1], ar ? 'مصدر الأسعار الرسمي' : 'Official pricing source') +
    ' · <time datetime="' + encode(pricing[4]) + '">' + encode(pricing[4]) + '</time></p>'
  : '<p>' + (ar ? 'راجع الموقع الرسمي لمعرفة الأسعار الحالية.' : 'Check the official site for current pricing.') + '</p>'}</section>
<section><h2>${ar ? 'البدء' : 'Getting started'}</h2><ol>
<li>${anchor(tool.url, ar ? 'افتح الموقع الرسمي' : 'Open the official site')}</li>
<li>${ar ? 'ابدأ بمهمة قصيرة مرتبطة باستخدام الأداة الأساسي.' : 'Start with a short task that fits the primary use.'}</li>
<li>${ar ? 'راجع النتيجة وحدود الخطة قبل متابعة مشروعك.' : 'Review the result and plan limits before continuing your project.'}</li>
</ol></section>
${trialExamples[tool.category] ? '<section><h2>' + (ar ? 'اختبار عملي سريع' : 'Quick practical trial') + '</h2><p>' +
  encode(trialExamples[tool.category][ar ? 0 : 1]) + '</p></section>' : ''}
${related.length ? '<section><h2>' + (ar ? 'أدوات مشابهة' : 'Similar tools') + '</h2>' +
  list(related.map(candidate => anchor('../' + candidate.id + '/', candidate.name))) + '</section>' : ''}
<p>${anchor('../../../?tool=' + tool.id, ar ? 'التفاصيل في دليل أطلس' : 'Details in the Atlas directory')}</p>`;
      generated.set(address + 'index.html', page(lang, address, profile(other, tool.id), tool.name,
        description, content, { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: tool.name,
          url: tool.url, description, applicationCategory: tool.category, inLanguage: lang }));
    }
  }
}

const pages = [...generated.keys()].sort().map(file => origin + file.replace(/index\.html$/, ''));
generated.set('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  [origin, ...pages].map(url => '<url><loc>' + encode(url) + '</loc></url>').join('\n') + '\n</urlset>\n');
generated.set('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + 'sitemap.xml\n');

const check = process.argv.includes('--check');
for (const [file, contents] of generated) {
  const target = path.join(root, file);
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== contents) {
      throw new Error('Generated directory is stale. Run node .github/scripts/build-directory.cjs');
    }
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents);
  }
}
for (const lang of languages) {
  for (const kind of ['tools', 'categories']) {
    const base = path.join(lang, kind);
    for (const name of fs.readdirSync(path.join(root, base))) {
      const file = path.join(base, name, 'index.html');
      if (generated.has(file)) continue;
      if (check) throw new Error('Stale generated page ' + file);
      fs.rmSync(path.join(root, file), { force: true });
      const folder = path.dirname(path.join(root, file));
      if (!fs.readdirSync(folder).length) fs.rmdirSync(folder);
    }
  }
}
console.log(`${tools.length} tools, ${previews.tools.length} previews, ${pages.length} bilingual directory pages`);
