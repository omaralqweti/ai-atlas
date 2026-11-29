'use strict';

window.AtlasDiscovery = (() => {
  let catalog = {tools: {}};
  let pending;
  let indexes = new WeakMap();
  const selected = new Set();
  const tr = pair => Array.isArray(pair) ? t(pair[0], pair[1]) : '';
  const tokens = value => normalized(value).match(/[\p{L}\p{N}]+/gu) || [];
  const fold = word => word.replace(/^(?:وال|بال|لل|ال)(?=[\u0621-\u064a]{3})/u, '');
  const split = value => tokens(value).map(fold);
  const unknown = () => t('لم يُوثّق بعد', 'Not yet verified');

  function normalized(value) {
    return String(value || '').normalize('NFKC').toLowerCase()
      .replace(/[\u064b-\u065f\u0670\u0640]/gu, '').replace(/[آأإٱ]/gu, 'ا')
      .replace(/ى/gu, 'ي').replace(/ة/gu, 'ه').replace(/[’']/gu, '');
  }

  // Each group describes a concrete task. IDs are editorial matches in the directory.
  const groups = [
    ['لخص تلخيص ملخص اختصار summarize summarise summary summaries document documents مستند مستندات وثيقة', 'chatgpt claude gemini notebooklm'],
    ['بحث علمي دراسة دراسات ورقة ابحاث مصادر أكاديمية بحثية literature paper papers research scientific citation citations references bibliography scholarly', 'semantic-scholar elicit consensus connected-papers scite scispace researchrabbit perplexity'],
    ['عرض عروض تقديم تقديمي شرائح باوربوينت slides slide deck presentation powerpoint slideshow', 'canva gamma beautiful-ai pitch slidesai'],
    ['صور صورة رسومات ارسم تصوير images image illustration illustrations pictures artwork photo imagery', 'midjourney adobe-firefly ideogram leonardo-ai recraft krea freepik'],
    ['مقاطع مشهد اصنعفيديو فيديو فيديوهات clips clip video videos footage film', 'runway luma pika kling heygen synthesia veed kapwing'],
    ['تعليق نطق راوي قراءة أصوات narration narrator voiceover speech synthesis tts', 'elevenlabs murf playht speechify fliki'],
    ['برمجة كود أكواد تصحيحكود سكربت بايثون coding code python javascript debugger programming programmer', 'github-copilot cursor aider continue replit tabnine windsurf'],
    ['موقع مواقع واجهة برمجةموقع ويب website site websites prototype frontend landing', 'framer relume bolt lovable v0 replit'],
    ['جدول جداول حسابية اكسل بيانات إحصاء تحليل charts sheets sheet excel dashboard spreadsheet spreadsheets analytics data', 'rows julius-ai power-bi tableau hex dataiku'],
    ['نحو املاء تدقيق قواعد لغوي proofreading spelling proofread grammar grammatically punctuation', 'grammarly languagetool quillbot prowritingaid'],
    ['صياغة كتابة مقال تحرير كتابةمسودة كتابةقصة rewrite writing draft paraphrase copywriting story', 'wordtune quillbot jasper rytr writesonic sudowrite'],
    ['دروس مذاكرة دراسة شرح مراجعة اختبار تدريس معلم students teaching lesson lessons learn study quiz revision classroom flashcards', 'notebooklm khan-academy quizlet brisk-teaching magicschool diffit'],
    ['تعلم لغة ترجمة ترجم مترجم translate translation translator languages bilingual', 'deepl google-translate duolingo'],
    ['رياضيات معادلة معادلات حساب تفاضل جبر math maths equation equations algebra calculus', 'photomath mathway wolfram-alpha khan-academy'],
    ['تفريغ فرغ اجتماع اجتماعات محضر محادثة تسجيل meeting meetings transcription transcribe transcript minutes', 'otter fireflies fathom tactiq descript'],
    ['تشويش ضوضاء تنقية نقاء ضجيج noise denoise audio-cleanup audio-enhancement', 'auphonic krisp adobe-podcast'],
    ['موسيقى لحن الحان أغنية موسيقي music song melody instrumental', 'suno udio soundraw'],
    ['تنظيم مشاريع مهام إدارة اتمتة workflows workflow automation organise organize project tasks', 'clickup asana notion-ai taskade monday zapier make'],
    ['شعار تصميم هوية مصمم لوجو logo branding graphic design graphics layout', 'canva figma looka recraft krea'],
    ['خصوصية بياناتي محلي جهاز locally offline', ''],
    ['دردشة محادثة دردش شات chatbot chat assistant', 'chatgpt claude gemini le-chat microsoft-copilot qwen deepseek']
  ].map(([words, ids]) => ({terms: new Set(split(words)), ids: new Set(ids.split(' ').filter(Boolean))}));
  const aliases = {
    chatgpt: 'شات جي بي تي تشات جيبيتي تشاتجيبيتي شاتجبت chat gpt',
    claude: 'كلود', gemini: 'جيميني جيميناي جمني', copilot: 'كوبايلوت كوبيلوت كوبايلت',
    'github-copilot': 'غيت هب جيتهاب كوبايلوت كوبيلوت github copilot',
    'microsoft-copilot': 'مايكروسوفت كوبايلوت كوبيلوت microsoft copilot',
    midjourney: 'ميدجورني ميدجورني ميد جيرني', canva: 'كانفا كانڤا', perplexity: 'بيربلكسيتي بيربلكستي',
    notebooklm: 'نوت بوك نوتبوك', cursor: 'كرسر كيرسر كورسر', deepseek: 'ديب سيك ديبسيك',
    elevenlabs: 'إليفن لابز اليفنلابز', runway: 'رانواي رنواي', gamma: 'جاما غاما',
    figma: 'فيجما فيغما', deepl: 'ديب ال', 'google-translate': 'مترجم جوجل ترجمة قوقل',
    lovable: 'لوفابل لوفبل', suno: 'سونو', otter: 'أوتر', replit: 'ربليت ريبليت'
  };
  const stop = new Set(split('اريد أحتاج احتاج أداة أدوات تطبيق موقع برنامج اساعد يساعد يساعدني اقدر ابغى ابي ممكن من في عن الى على مع لي ما هو هي لكي حتى كيف اعمل أفضل بها به هذا هذه شيء ذكاء اصطناعي الذي ان اكتب اريدها عندي جدا يستخدم استخدام بدون دون مناسب مناسبة an and at can could do find for help how i in is me my of on one please that the to with would ai a tool tools app need want best using use for a something make create generate'));
  const constraints = [
    ['noCard', /(?:بدون|دون|بلا)\s+(?:بطاقه|كرت)|(?:no|without(?: a)?) (?:credit |bank )?card/gu],
    ['noSignup', /(?:بدون|دون|بلا)\s+(?:تسجيل(?: دخول)?|حساب)|(?:no|without(?: an?)?) (?:sign[ -]?up|account|registration|login)/gu],
    ['fullyFree', /(?:مجاني(?:ه)? (?:بالكامل|تماما)|(?:fully|completely|entirely) free)/gu],
    ['free', /(?:مجانيه|مجاني|بالمجان|\bfree\b)(?![ -](?:trial|credits))/gu],
    ['offline', /(?:بدون|دون|بلا)\s+(?:انترنت|نت|اتصال)|(?:دون|بدون)\s+الاتصال|\boffline\b|without (?:internet|a connection)|محليا/gu],
    ['openSource', /مفتوح(?:ه)?\s+(?:ال)?مصدر|\bopen[ -]source\b/gu],
    ['arabic', /(?:بالعربيه|بالعربي|العربيه|عربيه|عربي|\barabic\b)/gu]
  ];
  const filterNames = {
    free: ['خطة مجانية موثّقة', 'Verified free plan'],
    fullyFree: ['مجانية بالكامل', 'Entirely free'],
    noCard: ['استخدام موثّق دون بطاقة', 'Verified use without a card'],
    noSignup: ['استخدام موثّق دون حساب', 'Verified use without an account'],
    openSource: ['مفتوحة المصدر', 'Open source'],
    offline: ['استخدام دون إنترنت', 'Works offline'],
    arabic: ['دعم موثّق للعربية', 'Verified Arabic support'],
    privacy: ['معلومات موثّقة عن الخصوصية', 'Documented privacy controls'],
    beginner: ['مع تمرين بداية من أطلس', 'With an Atlas starter exercise']
  };

  function parse(query) {
    let text = normalized(query).slice(0, 260);
    const required = [];
    for (const [key, pattern] of constraints) {
      text = text.replace(pattern, () => { required.push(key); return ' '; });
    }
    const raw = split(text);
    const words = [...new Set(raw.filter(word => word.length > 1 && !stop.has(word)))].slice(0, 12);
    if (!words.length && !required.length && raw.length === 1) words.push(raw[0]);
    return {phrase: raw.join(' '), words, required: [...new Set(required)]};
  }

  function record(tool) {
    const id = typeof tool === 'string' ? tool : tool?.id;
    return id && Object.hasOwn(catalog.tools, id) ? catalog.tools[id] : undefined;
  }

  function availability(tool) {
    const labels = {
      retired: ['توقفت الخدمة', 'Service discontinued'],
      windingDown: ['أُعلن إيقاف الخدمة تدريجيًا', 'Service is winding down'],
      redirected: ['الرابط يحيل إلى خدمة أخرى', 'Official link redirects to another product'],
      uncertain: ['حالة الخدمة تحتاج إلى تحقق', 'Service availability needs verification']
    };
    return tr(labels[record(tool)?.availability]);
  }
  function load() {
    if (!pending) pending = fetch('facts.json', {credentials: 'omit'}).then(async response => {
      if (!response.ok) throw new Error('facts');
      const data = await response.json();
      if (!data || !data.tools || Array.isArray(data.tools) || typeof data.tools !== 'object') throw new Error('schema');
      catalog = data;
      indexes = new WeakMap();
      return true;
    }).catch(() => { pending = undefined; return false; });
    return pending;
  }

  function has(tool, key) {
    const entry = record(tool);
    if (key === 'beginner') return taskTags(tool).length > 0 && Boolean(examples[tool.category]);
    if (key === 'free') return entry?.plans?.some(plan => plan.free === true) || has(tool, 'fullyFree');
    return entry?.facts?.some(fact => fact.key === key && (key === 'privacy' || fact.value === true)) || false;
  }

  function info(tool) {
    let item = indexes.get(tool);
    if (item) return item;
    const names = [tool.name, tool.id, aliases[tool.id]].filter(Boolean).map(value => split(value).join(' '));
    const fields = [
      tool.focus, toolFocus.get(tool.focus), tool.category, tool.category_ar,
      ...taskTags(tool).flatMap(row => row.slice(0, 2))
    ];
    if (tool.description_ar && !tool.description_ar.startsWith('أداة ضمن مجال')) fields.push(tool.description_ar);
    if (tool.description) fields.push(tool.description);
    item = {
      names, nameWords: [...new Set(names.flatMap(split))],
      literal: [...new Set(fields.flatMap(split).filter(word => !stop.has(word)))],
      groups: groups.filter(group => group.ids.has(tool.id))
    };
    indexes.set(tool, item);
    return item;
  }

  // Restricted Damerau-Levenshtein with an early cutoff for misspellings and adjacent swaps.
  function near(a, b) {
    if (a.length < 4 || b.length < 4) return false;
    const limit = Math.min(a.length, b.length) >= 7 ? 2 : 1;
    if (Math.abs(a.length - b.length) > limit || Math.max(a.length, b.length) > 32) return false;
    let prev = Array.from({length: b.length + 1}, (_, i) => i);
    let earlier;
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let min = i;
      for (let j = 1; j <= b.length; j++) {
        let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + Number(a[i - 1] !== b[j - 1]));
        if (earlier && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, earlier[j - 2] + 1);
        row.push(d);
        min = Math.min(min, d);
      }
      if (min > limit) return false;
      earlier = prev;
      prev = row;
    }
    return prev[b.length] <= limit;
  }

  function score(tool, query, topicMatches) {
    const idx = info(tool);
    const exactName = query.phrase && idx.names.includes(query.phrase);
    let points = exactName ? 90 : 0, hits = 0;
    for (const word of query.words) {
      let pointsForWord = 0;
      if (idx.nameWords.includes(word)) pointsForWord = 24;
      else if (word.length >= 2 && idx.nameWords.some(name => name.startsWith(word))) pointsForWord = 14;
      else if (idx.literal.includes(word)) pointsForWord = 10;
      else if (idx.nameWords.some(name => near(word, name))) pointsForWord = 9;
      else if (idx.groups.some(group => topicMatches.get(word).has(group))) pointsForWord = 8;
      else if (word.length >= 3 && idx.literal.some(term => term.startsWith(word))) pointsForWord = 5;
      else if (idx.literal.some(term => near(word, term))) pointsForWord = 4;
      if (pointsForWord) { hits++; points += pointsForWord; }
    }
    if (exactName) return points;
    if (query.words.length && hits < Math.max(1, Math.ceil(query.words.length * 0.4))) return 0;
    return points + (hits && hits === query.words.length ? 7 : 1);
  }

  function ranked(list, parsed) {
    const topicMatches = new Map(parsed.words.map(word => [word, new Set(groups.filter(group =>
      group.terms.has(word) || (word.length > 4 && [...group.terms].some(term => near(word, term)))))
    ]));
    return list.filter(tool => parsed.required.every(key => has(tool, key)))
      .map(tool => ({tool, score: score(tool, parsed, topicMatches)}))
      .filter(row => row.score > 0).sort((a, b) => b.score - a.score);
  }

  function rank(list, query) {
    if (!String(query || '').trim()) return list.slice();
    const parsed = parse(query);
    return ranked(list, parsed).map(row => row.tool);
  }

  function filter(tool) { return [...selected].every(key => has(tool, key)); }
  function clear() { selected.clear(); }
  const active = () => selected.size;
  function filters() {
    const form = el('form');
    const options = el('fieldset');
    options.append(el('legend', t('الشروط المطلوبة في نتائج البحث', 'Conditions for search results')));
    const changes = new Map();
    for (const [key, names] of Object.entries(filterNames)) {
      const input = el('input');
      input.type = 'checkbox';
      input.checked = selected.has(key);
      const count = tools.filter(tool => has(tool, key)).length;
      const title = el('label');
      title.style.display = 'block';
      title.append(input, document.createTextNode(' ' + tr(names) + ' (' + count + ')'));
      changes.set(key, input);
      options.append(title);
    }
    const submit = el('button', t('اعرض الأدوات المطابقة', 'Show matching tools'));
    submit.type = 'submit';
    submit.className = 'primary';
    const reset = button(t('مسح الاختيارات', 'Clear selections'), () => {
      for (const input of changes.values()) input.checked = false;
    });
    reset.type = 'button';
    form.append(options, el('p', t('تُستبعد الأداة إذا لم نجد دليلًا على الشرط المختار. افتح ملفها لقراءة المصدر والحدود.', 'A tool appears only when the selected condition is documented. Open its profile for the source and limits.')), submit, reset);
    form.onsubmit = event => {
      event.preventDefault();
      selected.clear();
      for (const [key, input] of changes) if (input.checked) selected.add(key);
      $('modal').close(); render();
      $('directory')?.scrollIntoView?.({block:'start'});
    };
    show(el('h2', t('فلاتر الدليل', 'Directory filters')), form);
  }

  function source(entry, index, label) {
    try {
      const url = new URL(entry?.sources?.[index]);
      if (url.protocol !== 'https:') return null;
      const anchor = el('a', label || t('المصدر الرسمي ↗', 'Official source ↗'));
      anchor.href = url.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      return anchor;
    } catch { return null; }
  }
  const amount = value => '$' + new Intl.NumberFormat('en-US', {maximumFractionDigits: 2}).format(value);
  const valid = number => typeof number === 'number' && Number.isFinite(number) && number >= 0;
  function planPrices(plan) {
    const parts = [];
    if (plan.free) parts.push(t('مجاني', 'Free'));
    if (valid(plan.monthly) && !(plan.free && plan.monthly === 0)) parts.push(amount(plan.monthly) + t(' شهريًا بفوترة شهرية', '/month on monthly billing'));
    if (valid(plan.oneTime)) parts.push(amount(plan.oneTime) + t(' دفعة واحدة', ' one-time'));
    if (valid(plan.annual)) parts.push(amount(plan.annual) + t(' إجمالي السنة', ' total per year'));
    if (valid(plan.annualMonthly)) parts.push(amount(plan.annualMonthly) + t(' شهريًا عند الدفع السنوي', '/month billed annually'));
    return parts.join(' · ');
  }
  function monthly(tool) {
    return (record(tool)?.plans || []).filter(plan => valid(plan.monthly) && plan.monthly > 0 && plan.comparable !== false && !plan.unit)
      .sort((a, b) => a.monthly - b.monthly)[0];
  }
  function price(tool) {
    const paid = monthly(tool);
    const parts = [];
    if (has(tool, 'free')) parts.push(t('خيار مجاني', 'Free option'));
    if (paid) parts.push(paid.name + ' ' + amount(paid.monthly) + t(' / شهر', '/month'));
    if (!parts.length) {
      const annual = (record(tool)?.plans || []).find(plan => valid(plan.annual) || valid(plan.annualMonthly));
      if (annual) parts.push(annual.name + ' · ' + planPrices(annual));
    }
    return parts.join(' · ') || unknown();
  }

  function facts(tool) {
    const panel = el('section');
    panel.className = 'profile-section';
    panel.append(el('h3', t('الخطط والمعلومات الموثّقة', 'Sourced plans and facts')));
    const entry = record(tool);
    const state = availability(tool);
    if (state) panel.append(el('p', state));
    if (!entry || !entry.plans?.length && !entry.facts?.length) {
      panel.append(el('p', t('لم يكتمل توثيق خطط هذه الأداة وشروطها. يمكنك الرجوع إلى موقعها مباشرة.', 'We have not yet verified this tool’s plans and conditions. Consult its official site.')), link(tool));
      return panel;
    }
    panel.append(el('small', t('تاريخ مراجعة المصادر', 'Sources checked') + ' · ' + (entry.checked || catalog.checked)));
    for (const plan of entry.plans || []) {
      const box = el('div');
      box.append(el('h4', plan.name), el('p', planPrices(plan) || t('راجع شروط الخطة', 'See plan terms')));
      if (plan.limit) box.append(el('p', tr(plan.limit)));
      const anchor = source(entry, plan.source, t('شروط الخطة ↗', 'Plan terms ↗'));
      if (anchor) box.append(anchor);
      panel.append(box);
    }
    const fx = catalog.exchange;
    if (fx?.currency === 'OMR' && Number.isFinite(fx.usdPerUnit) && fx.usdPerUnit > 0) {
      const rates = el('details');
      rates.append(el('summary', t('تقدير الأسعار بالريال العُماني', 'Estimate prices in Omani rials')));
      const fees = el('ul');
      const periods = [['monthly','لشهر بفوترة شهرية','monthly billing'],['annual','إجمالي السنة','annual total'],['annualMonthly','للشهر بفوترة سنوية','per month billed annually'],['oneTime','دفعة واحدة','one-time']];
      const format = new Intl.NumberFormat(ar ? 'ar-OM' : 'en-OM', {style:'currency',currency:'OMR'});
      for (const plan of entry.plans || []) {
        for (const [key, a, b] of periods) if (valid(plan[key]) && plan[key] > 0) {
          fees.append(el('li', plan.name + ' · ' + format.format(plan[key] / fx.usdPerUnit) + ' · ' + t(a,b)));
        }
      }
      if (fees.children.length) {
        rates.append(fees, el('small', t('حسب سعر الربط الرسمي. قد تضاف ضرائب ورسوم تحويل.', 'Based on the official peg. Taxes and conversion fees may apply.')));
        const anchor = source({sources:[fx.source]}, 0, t('البنك المركزي العُماني ↗', 'Central Bank of Oman ↗'));
        if (anchor) rates.append(document.createTextNode(' '), anchor);
        panel.append(rates);
      }
    }
    if (entry.facts?.length) {
      const list = el('ul');
      for (const fact of entry.facts) {
        const item = el('li', tr(fact.text) + ' ');
        const anchor = source(entry, fact.source);
        if (anchor) item.append(anchor);
        list.append(item);
      }
      panel.append(list);
    }
    return panel;
  }

  function field(label, input) {
    const wrap = el('label', label);
    wrap.style.cssText = 'display:grid;gap:.3rem';
    input.style.maxWidth = '100%';
    wrap.append(input);
    return wrap;
  }
  function picker(options) {
    const select = el('select');
    for (const [key, a, b] of options) select.add(new Option(t(a, b), key));
    return select;
  }

  function advisor() {
    const form = el('form');
    form.style.cssText = 'display:grid;gap:.7rem';
    const task = el('input');
    task.type = 'search'; task.maxLength = 220;
    task.placeholder = t('مثلًا، تفريغ اجتماع أو تصميم عرض دراسي', 'For example, transcribe a meeting or design a school presentation');
    const budget = picker([['any','أي ميزانية','Any budget'],['free','خيار مجاني موثّق','Verified free option'],['10','حتى 10 دولارات شهريًا','Up to $10/month'],['25','حتى 25 دولارًا شهريًا','Up to $25/month']]);
    const skill = picker([['start','أبدأ لأول مرة','Getting started'],['regular','لدي خبرة','Experienced']]);
    const lang = picker([['any','أي لغة','Any language'],['ar','تتطلب المهمة دعم العربية','Verified Arabic support required']]);
    const submit = el('button', t('اعرض الترشيحات', 'Find recommendations'));
    submit.className = 'primary'; submit.type = 'submit';
    form.append(field(t('ما الذي تريد إنجازه؟', 'What would you like to do?'), task),
      field(t('الميزانية', 'Budget'), budget), field(t('خبرتك', 'Experience'), skill), field(t('لغة المهمة', 'Task language'), lang), submit);
    const result = el('div'); result.setAttribute('aria-live','polite');
    form.onsubmit = event => {
      event.preventDefault(); result.replaceChildren();
      if (!task.value.trim()) { task.focus(); result.append(el('p', t('اكتب المهمة أولًا.', 'Describe your task first.'))); return; }
      const parsed = parse(task.value);
      if (budget.value === 'free') parsed.required.push('free');
      if (lang.value === 'ar') parsed.required.push('arabic');
      let options = ranked(tools.filter(tool => !availability(tool)), parsed);
      if (['10','25'].includes(budget.value)) options = options.filter(({tool}) =>
        has(tool, 'free') || (monthly(tool)?.monthly ?? Infinity) <= Number(budget.value));
      if (skill.value === 'start') options.sort((a, b) =>
        (b.score + (has(b.tool, 'beginner') ? 4 : 0)) - (a.score + (has(a.tool, 'beginner') ? 4 : 0)));
      if (!options.length) {
        result.append(el('p', t('لم نجد تطابقًا بهذه الشروط. جرّب كلمة أقصر أو وسّع الميزانية أو اللغة.', 'No matches meet these conditions. Try a shorter term or broaden the budget or language.')));
        return;
      }
      for (const {tool} of options.slice(0, 4)) {
        const box = el('section'); box.className = 'profile-section';
        box.append(toolTitle('h3', tool), el('p', t('سبب الترشيح', 'Why this matches') + ' · ' + focus(tool)), el('p', price(tool)));
        const reasons = [...new Set(parsed.required)].map(key => tr(filterNames[key]));
        if (reasons.length) box.append(el('p', reasons.join(t('، ', ', '))));
        const entry = record(tool);
        const plans = entry?.plans || [];
        const chosenPlan = plans.find(plan => plan.free && plan.limit) || plans.find(plan => plan.limit);
        if (chosenPlan) box.append(el('p', chosenPlan.name + ' · ' + tr(chosenPlan.limit)));
        else box.append(el('p', t('حدود الاستخدام غير موثّقة هنا. راجع شروط الأداة قبل البدء.', 'Usage limits are not verified here. Check the tool’s terms before starting.')));
        if (skill.value === 'start' && examples[tool.category]) box.append(el('p', tr(examples[tool.category])));
        else {
          const steps = (ar ? workflows : enSteps)[tool.category];
          if (steps?.length) box.append(el('p', t('فحص مقترح', 'Suggested check') + ' · ' + steps[steps.length - 1]));
        }
        box.append(button(t('تفاصيل ومصادر', 'Details and sources'), () => details(tool)), button(t('اعرض البدائل', 'Find alternatives'), () => alternatives(tool)));
        result.append(box);
      }
    };
    show(el('h2', t('مستشار أطلس', 'Atlas Advisor')),
      el('p', t('يحلّل المستشار وصفك على جهازك، ويرتّب أدوات الدليل حسب المهمة والميزانية. يدعم إدخال العربية والإنجليزية.', 'Your device matches your task and budget to tools in the directory. Enter Arabic or English.')), form, result);
    task.focus();
  }

  function alternatives(tool) {
    const mode = picker([['any','جميع البدائل القريبة','All related alternatives'],['free','بخيار مجاني','With a free option'],['cheaper','خطة شهرية أرخص','Lower monthly plan'],['arabic','دعم العربية','Arabic support'],['openSource','مفتوحة المصدر','Open source'],['noCard','دون بطاقة','No card'],['noSignup','دون حساب','No signup'],['offline','استخدام محلي','Offline use']]);
    const body = el('div');
    body.setAttribute('aria-live','polite');
    const related = info(tool).groups;
    const base = monthly(tool);
    function update() {
      body.replaceChildren();
      if (mode.value === 'cheaper' && !base) {
        body.append(el('p', t('لا يوجد سعر شهري فردي موثّق للأداة الأصلية لإجراء مقارنة عادلة. يمكن اختيار «بخيار مجاني».', 'There is no verified individual monthly price for the original tool. Choose “With a free option” to find documented free plans.')));
        return;
      }
      const rows = tools.filter(item => item.id !== tool.id && !availability(item)).map(item => {
        const shared = info(item).groups.filter(group => related.includes(group)).length;
        return {item, shared, same: item.category === tool.category};
      }).filter(({same, shared}) => same || shared > 0)
        .filter(({item}) => mode.value === 'any' || (mode.value === 'cheaper'
          ? (monthly(item)?.monthly ?? Infinity) < base.monthly : has(item, mode.value)))
        .sort((a,b) => b.shared - a.shared || Number(b.same) - Number(a.same) || Number(Boolean(record(b.item))) - Number(Boolean(record(a.item))));
      if (!rows.length) body.append(el('p', t('لا يوجد بديل موثّق بهذه الشروط في الدليل حاليًا.', 'No documented alternatives meet these conditions in the current directory.')));
      for (const {item} of rows.slice(0, 8)) {
        const section = el('section'); section.className = 'profile-section';
        section.append(toolTitle('h3', item), el('p', focus(item) + ' · ' + price(item)));
        const plan = monthly(item);
        if (base && plan && mode.value === 'cheaper') section.append(el('p', t('الفرق الشهري بين الخطتين المعروضتين', 'Monthly difference between these listed plans') + ' · ' + amount(base.monthly - plan.monthly)));
        const note = record(item)?.facts?.find(fact => fact.key === mode.value);
        if (note) section.append(el('p', tr(note.text)));
        section.append(button(t('ملف الأداة', 'Tool profile'), () => details(item)), button(t('مقارنة بالأصل', 'Compare with original'), () => {
          chosen.clear(); chosen.add(tool.id); chosen.add(item.id); render(); compare();
        }));
        body.append(section);
      }
    }
    mode.onchange = update; update();
    show(el('h2', t('بدائل', 'Alternatives to') + ' ' + tool.name),
      el('p', focus(tool) + ' · ' + price(tool)), field(t('الأولوية', 'Priority'), mode), body);
  }

  function compare() {
    const all = [...chosen].map(id => tools.find(tool => tool.id === id)).filter(Boolean).slice(0, 4);
    if (all.length < 2) {
      show(el('h2', t('مقارنة الأدوات', 'Compare tools')), el('p', t('اختر أداتين إلى أربع من الدليل بزر + لكل أداة.', 'Use + on two to four tools in the directory.')));
      return;
    }
    const displayFact = (tool, key) => {
      const rows = record(tool)?.facts?.filter(fact => fact.key === key) || [];
      return rows.length ? rows.map(fact => tr(fact.text)).join(' ') : unknown();
    };
    const rows = [
      [t('المجال', 'Category'), cat],
      [t('الاستخدام', 'Focus'), focus],
      [t('الخطط', 'Plans'), price],
      [t('حدود الخطط المجانية', 'Free plan limits'), tool => {
        const plans = (record(tool)?.plans || []).filter(plan => plan.free);
        if (!plans.length) return unknown();
        return plans.map(plan => plan.limit ? tr(plan.limit) : t('الخطة موثّقة، وحدودها غير مدوّنة.', 'Free plan documented. Limit not recorded.')).join(' ');
      }],
      [t('العربية', 'Arabic support'), tool => displayFact(tool, 'arabic')],
      [t('الخصوصية', 'Privacy'), tool => displayFact(tool, 'privacy')],
      [t('تنبيهات التوفر', 'Availability notices'), tool => availability(tool) || t('لا تنبيه مسجل', 'No recorded notice')],
      [t('دون إنترنت', 'Offline use'), tool => displayFact(tool, 'offline')],
      [t('دون بطاقة', 'Use without a card'), tool => displayFact(tool, 'noCard')],
      [t('البدء', 'Getting started'), tool => examples[tool.category] ? tr(examples[tool.category]) : unknown()]
    ].map(([label, describe]) => ({label, values: all.map(describe)}));
    const differences = el('input'); differences.type = 'checkbox';
    const diffLabel = el('label');
    diffLabel.append(differences, document.createTextNode(' ' + t('عرض الاختلافات فقط', 'Show differences only')));
    const tableWrap = el('div'); tableWrap.style.cssText = 'overflow-x:auto;max-width:100%';
    tableWrap.tabIndex = 0;
    tableWrap.setAttribute('role', 'region');
    tableWrap.setAttribute('aria-label', t('جدول المقارنة', 'Comparison table'));
    const table = el('table');
    table.style.cssText = 'width:100%;font-size:.94rem;line-height:1.55;min-width:' + (all.length * 135 + 95) + 'px';
    const head = table.createTHead().insertRow();
    for (const label of [t('معيار المقارنة', 'Criterion'), ...all.map(tool => tool.name)]) {
      const th = el('th', label); th.scope = 'col'; head.append(th);
    }
    const body = table.createTBody();
    function draw() {
      body.replaceChildren();
      for (const {label, values} of rows) {
        if (differences.checked && new Set(values).size < 2) continue;
        const row = body.insertRow();
        const th = el('th', label); th.scope = 'row'; row.append(th);
        for (const value of values) row.append(el('td', value));
      }
    }
    differences.onchange = draw; draw(); tableWrap.append(table);
    const actions = el('div'); actions.className = 'profile-links';
    const status = el('p'); status.setAttribute('role','status');
    const ids = all.map(tool => tool.id);
    const save = button(t('حفظ المقارنة', 'Save comparison'), () => {
      let saved = [];
      try {
        const parsed = JSON.parse(preferences.get('atlasComparisons') || '[]');
        if (Array.isArray(parsed)) saved = parsed.filter(ids => Array.isArray(ids) && ids.length >= 2 && ids.length <= 4 && ids.every(id => typeof id === 'string'));
      } catch { /* A malformed old preference can be replaced by this explicit save. */ }
      const same = saved.some(existing => existing.length === ids.length && ids.every(id => existing.includes(id)));
      if (!same && saved.length >= 30) { status.textContent = t('لديك 30 مقارنة محفوظة بالفعل.', 'You already have 30 saved comparisons.'); return; }
      if (!same) preferences.set('atlasComparisons', JSON.stringify([...saved, ids]));
      status.textContent = same ? t('المقارنة محفوظة مسبقًا.', 'This comparison is already saved.') : t('تم حفظ المقارنة.', 'Comparison saved.');
    });
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('compare', ids.join(','));
    const share = button(t('نسخ رابط المقارنة', 'Copy comparison link'), async () => {
      try { await navigator.clipboard.writeText(url.href); status.textContent = t('نُسخ رابط المقارنة.', 'Comparison link copied.'); }
      catch {
        const copy = el('input'); copy.readOnly = true; copy.value = url.href;
        copy.setAttribute('aria-label', t('رابط المقارنة', 'Comparison link')); status.replaceChildren(copy); copy.select();
      }
    });
    const download = button(t('تصدير CSV', 'Export CSV'), () => {
      const cell = value => {
        let text = String(value);
        if (/^[\s]*[=+@-]/u.test(text)) text = "'" + text;
        return '"' + text.replaceAll('"', '""') + '"';
      };
      const lines = [[t('المعيار', 'Criterion'), ...all.map(tool => tool.name)],
        ...rows.filter(row => !differences.checked || new Set(row.values).size > 1).map(row => [row.label, ...row.values]),
        [t('المواقع الرسمية', 'Official websites'), ...all.map(tool => tool.url)]];
      const blob = new Blob(['\ufeff' + lines.map(row => row.map(cell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'});
      const uri = URL.createObjectURL(blob);
      const anchor = el('a'); anchor.href = uri; anchor.download = 'atlas-comparison.csv';
      document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(uri), 4000);
    });
    actions.append(save, share, download);
    const priority = picker([['focus','اختر معيارًا', 'Choose a priority'],['free','خطة مجانية','Free plan'],['arabic','العربية', 'Arabic'],['privacy','توثيق الخصوصية','Documented privacy'],['noCard','دون بطاقة','No card'],['offline','تشغيل دون إنترنت','Offline use']]);
    const fit = el('p'); fit.setAttribute('aria-live','polite');
    priority.onchange = () => {
      if (priority.value === 'focus') { fit.textContent = ''; return; }
      const matches = all.filter(tool => has(tool, priority.value));
      fit.textContent = matches.length ? t('أدوات تحقق الشرط الموثّق', 'Tools with documented support') + ' · ' + matches.map(tool => tool.name).join(t('، ', ', '))
        : t('لم نجد توثيقًا لهذا الشرط بين الأدوات المختارة.', 'This condition is not documented for the selected tools.');
    };
    const profiles = el('div'); profiles.className = 'profile-links';
    for (const tool of all) profiles.append(button(tool.name, () => details(tool)));
    show(el('h2', t('مقارنة الأدوات', 'Tool comparison')), diffLabel, tableWrap, field(t('ما أولويتك؟', 'What matters to you?'), priority), fit, actions, status, profiles);
  }

  return {rank, filter, filters, advisor, compare, alternatives, facts, load, record, price, clear, active, availability};
})();
