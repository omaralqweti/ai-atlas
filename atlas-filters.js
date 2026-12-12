'use strict';

const atlasFilters = (() => {
  // Scope each claim to the documented interface or capability.
  const evidence = {
    chatgpt: {
      platforms: ['web', 'android', 'ios'],
      language: ['القوائم وعناصر التحكم', 'Menus and controls'],
      source: 'https://help.openai.com/en/articles/8357869-changing-the-language-of-chatgpts-menus-and-controls'
    },
    gemini: {
      platforms: ['web', 'android', 'ios'],
      language: ['تطبيق الويب؛ يختلف التوفر حسب البلد والجهاز', 'Web app; availability varies by country and device'],
      source: 'https://support.google.com/gemini/answer/13575153',
      mobile: 'https://support.google.com/gemini/answer/14579026'
    },
    'microsoft-copilot': {
      platforms: [],
      language: ['دعم العربية للحسابات الشخصية', 'Arabic support for personal accounts'],
      source: 'https://support.microsoft.com/en-us/microsoft-365-copilot/supported-languages-for-microsoft-365-copilot'
    },
    replit: {
      platforms: ['web'],
      source: 'https://docs.replit.com/getting-started/intro-replit'
    },
    deepl: {
      platforms: ['web'],
      language: ['ترجمة النصوص', 'Text translation'],
      source: 'https://support.deepl.com/hc/en-us/articles/360019925219-DeepL-Translator-languages'
    },
    'adobe-firefly': {
      platforms: ['web', 'android', 'ios'],
      source: 'https://helpx.adobe.com/firefly/web/get-started/learn-the-basics/technical-requirements.html',
      mobile: 'https://helpx.adobe.com/firefly/mobile/get-set-up/learn-the-basics/technical-requirements.html'
    }
  };
  const get = tool => Object.hasOwn(evidence, tool.id) ? evidence[tool.id] : undefined;
  const platforms = { web: ['الويب', 'Web'], android: ['أندرويد', 'Android'], ios: ['آيفون وآيباد', 'iPhone and iPad'] };
  const ids = ['atlas-price-filter', 'atlas-language-filter', 'atlas-platform-filter', 'atlas-feature-filter'];
  const state = () => ids.map(id => $(id)?.value || '');

  function accepts(tool, [price, language, platform, feature]) {
    const plan = verifiedPrice(tool);
    const facts = get(tool);
    return (!price || (price === 'free' ? plan?.[3] === true : plan?.[3] === false)) &&
      (!language || Boolean(facts?.language)) &&
      (!platform || facts?.platforms.includes(platform)) &&
      (!feature || taskTags(tool).includes(atlasTasks[Number(feature)]));
  }

  function labelFields() {
    const options = [
      [t('السعر', 'Pricing'), [['free', t('خطة مجانية موثقة', 'Verified free plan')], ['paid', t('مدفوع دون خطة مجانية موثقة', 'Paid only (verified)')]]],
      [t('اللغة', 'Language'), [['ar', t('دعم العربية موثّق', 'Documented Arabic support')]]],
      [t('المنصة', 'Platform'), Object.entries(platforms).map(([key, names]) => [key, t(...names)])],
      [t('الميزة أو المهمة', 'Feature or task'), atlasTasks.map(([arabic, english], i) => [String(i), t(arabic, english)])]
    ];
    ids.forEach((id, i) => {
      const field = $(id);
      if (!field) return;
      const selected = field.value;
      const [label, values] = options[i];
      $(id + '-label').textContent = label;
      field.replaceChildren(new Option(t('الكل', 'Any'), ''), ...values.map(([key, value]) => new Option(value, key)));
      field.value = selected;
      field.onchange = render;
    });
    $('atlas-advanced-title').textContent = t('فلاتر متقدمة', 'Advanced filters');
    $('atlas-advanced-reset').textContent = t('مسح الفلاتر المتقدمة', 'Clear advanced filters');
    $('atlas-advanced-reset').onclick = () => { for (const id of ids) $(id).value = ''; render(); };
    $('atlas-advanced-help').textContent = t('تُعرض المطابقات الموثّقة للغة والمنصة فقط. تختلف المزايا حسب الأداة والخطة.',
      'Language and platform filters show documented matches only. Features vary by tool and plan.');
  }

  function describe(tool) {
    const facts = get(tool);
    if (!facts) return null;
    const target = el('div');
    const headings = [
      facts.language && t('العربية: ', 'Arabic: ') + t(...facts.language),
      facts.platforms.length && t('المنصات: ', 'Platforms: ') + facts.platforms.map(key => t(...platforms[key])).join(' · ')
    ].filter(Boolean);
    for (const heading of headings) target.append(el('p', heading));
    for (const [label, href] of [[t('المصدر الرسمي', 'Official source'), facts.source], [t('دعم الهاتف', 'Mobile availability'), facts.mobile]]) {
      if (!href) continue;
      const anchor = el('a', label);
      anchor.href = href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      target.append(anchor, document.createTextNode(' '));
    }
    return target;
  }
  function platformNames(tool) {
    return get(tool)?.platforms.map(key => t(...platforms[key])).join(' · ') || '';
  }
  return { state, accepts, labelFields, describe, get, platformNames };
})();
