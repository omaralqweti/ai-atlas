'use strict';

const atlasDiscovery = (() => {
  const paths = [
    [['الطلاب', 'Students'], ['Learning', 'Research']],
    [['المبرمجون', 'Developers'], ['Code']],
    [['المصممون', 'Designers'], ['Design', 'Images', 'Video']],
    [['المعلمون', 'Teachers'], ['Learning', 'Design']],
    [['أصحاب المشاريع', 'Business owners'], ['Productivity', 'Data', 'Writing']]
  ];

  function toolList(entries) {
    const list = el('ul');
    for (const [tool, description] of entries) {
      const item = el('li');
      item.append(button(tool.name, () => details(tool)), el('p', description));
      list.append(item);
    }
    return list;
  }

  function browseRoles() {
    const choices = el('div');
    choices.className = 'atlas-picks';
    const result = el('div');
    result.setAttribute('aria-live', 'polite');
    for (const [label, categories] of paths) {
      const choice = button(t(...label), () => {
        result.replaceChildren(el('h3', t(...label)), toolList(categories.flatMap(category =>
          tools.filter(tool => tool.category === category).slice(0, 3)
            .map(tool => [tool, focus(tool)]))));
        for (const option of choices.children) option.setAttribute('aria-pressed', String(option === choice));
      });
      choice.setAttribute('aria-pressed', 'false');
      choices.append(choice);
    }
    show(el('h2', t('اكتشف حسب المهنة', 'Discover by role')), choices, result);
  }

  function discoverAlternatives(tool) {
    const select = el('select');
    select.setAttribute('aria-label', t('الأداة التي تريد بديلًا لها', 'Tool to replace'));
    for (const entry of tools) select.add(new Option(entry.name, entry.id));
    if (tool) select.value = tool.id;
    const result = el('div');
    result.setAttribute('aria-live', 'polite');
    select.onchange = () => {
      const source = tools.find(entry => entry.id === select.value);
      if (!source) return;
      const sourceTasks = taskTags(source);
      const matches = tools
        .filter(entry => entry.id !== source.id && entry.category === source.category && verifiedPrice(entry)?.[3] === true)
        .map(entry => {
          const overlap = taskTags(entry).filter(tag => sourceTasks.includes(tag));
          const specialty = entry.focus === source.focus;
          return [entry, overlap, specialty];
        })
        .sort((a, b) => b[1].length - a[1].length || Number(b[2]) - Number(a[2]) ||
          Number(verifiedPrice(a[0])[0]) - Number(verifiedPrice(b[0])[0]));
      result.replaceChildren();
      if (!matches.length) {
        result.append(el('p', t('لا توجد خطة مجانية مؤكدة لأداة أخرى في هذا المجال.',
          'There is no verified free plan for another tool in this category.')));
        return;
      }
      result.append(toolList(matches.map(([entry, overlap, specialty]) => {
        const price = verifiedPrice(entry);
        const reason = overlap.length ? t('مهام مشتركة: ', 'Shared tasks: ') + overlap.map(task => t(task[0], task[1])).join('، ') :
          specialty ? t('التخصص نفسه', 'Same specialty') : t('المجال نفسه', 'Same category');
        const limit = price[5] ? t(price[5], price[6]) : t('راجع حدود الخطة في المصدر.', 'Check the source for plan limits.');
        return [entry, reason + ' · ' + limit + ' · ' + priceSummary(entry)];
      })));
      for (const [entry] of matches) {
        const source = el('a', t('أسعار ', 'Pricing for ') + entry.name);
        source.href = verifiedPrice(entry)[1];
        result.append(source, document.createTextNode(' '));
      }
    };
    select.onchange();
    show(el('h2', t('ابحث عن بديل مجاني', 'Find a free alternative')), select, result);
  }

  function recent(views, clear) {
    const entries = views.map(id => tools.find(tool => tool.id === id)).filter(Boolean);
    const counts = new Map();
    for (const tool of entries) counts.set(tool, (counts.get(tool) || 0) + 1);
    const unique = [...new Set(entries)];
    const frequent = [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const content = [el('h2', t('سجل المشاهدة', 'Viewing history')),
      el('p', t('يُحفظ في هذا المتصفح عند تفعيل التخصيص. ترتيب الأدوات حسب زياراتك.',
        'Stored in this browser when personalization is enabled. Rankings reflect your own views.'))];
    if (unique.length) content.push(toolList(unique.slice(0, 12).map(tool => [tool, cat(tool)])),
      button(t('مسح السجل', 'Clear history'), () => { if (clear()) recent([], clear); }));
    else content.push(el('p', t('سجل المشاهدة فارغ.', 'Your viewing history is empty.')));
    if (frequent.length) content.push(el('h3', t('الأكثر مشاهدة عندك', 'Your most-viewed tools')),
      toolList(frequent.map(([tool, count]) => [tool, t('عدد الزيارات: ', 'Views: ') + count])));
    show(...content);
  }

  function latest() {
    const entries = tools.filter(tool => typeof tool.created_at === 'string' && Number.isFinite(Date.parse(tool.created_at)))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 8);
    const content = entries.length ? toolList(entries.map(tool => [tool,
      t('أضيفت للدليل في ', 'Added to the directory on ') + new Date(tool.created_at).toISOString().slice(0, 10)])) :
      el('p', t('تواريخ إضافة الأدوات غير متاحة حاليًا.', 'Catalog addition dates are currently unavailable.'));
    show(el('h2', t('أحدث إضافات الدليل', 'Latest directory additions')), content);
  }

  return { browseRoles, discoverAlternatives, recent, latest };
})();
