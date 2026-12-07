'use strict';

const atlasExperience = (() => {
  const interestsKey = 'atlas-interests-v1';
  const activityKey = 'atlas-recent-tools-v1';
  const viewsKey = 'atlas-tool-views-v1';
  const draftKey = 'atlas-studio-inbox-v1';

  const recipes = [
    {
      id: 'video', category: 'Video', label: ['فيديو تعليمي', 'Educational video'],
      query: 'اصنع فيديو تعليمي', match: /فيديو|فديو|مونتاج|\bvideo|reels/,
      steps: [
        ['Research', 'تحقق من المصادر', 'Verify sources'],
        ['Writing', 'اكتب النص وحدد المشاهد', 'Write the script and outline scenes'],
        ['Images', 'جهّز الصور والأصول', 'Prepare visuals and assets'],
        ['Audio', 'سجّل التعليق الصوتي', 'Record narration'],
        ['Video', 'حرّر مقطعًا قصيرًا وراجعه', 'Edit and review a short clip']
      ]
    }, {
      id: 'site', category: 'Code', label: ['موقع أو تطبيق', 'Website or app'],
      query: 'ابني موقع متجاوب', match: /برمجه|برنامج|تطبيق|موقع|كود|\b(site|website|app|code|coding)\b/,
      steps: [
        ['Design', 'ارسم مسار المستخدم', 'Sketch the user journey'],
        ['Code', 'ابنِ أبسط نموذج قابل للتجربة', 'Build the smallest testable prototype'],
        ['Code', 'اختبر على الهاتف وراجع المدخلات', 'Test on mobile and review input handling']
      ]
    }, {
      id: 'study', category: 'Learning', label: ['مراجعة موضوع', 'Study a topic'],
      query: 'اريد اذاكر درس', match: /اذاكر|مذاكره|اختبار|امتحان|دراسه|درس|\b(study|learn|exam)\b/,
      steps: [
        ['Research', 'اجمع المصادر الأصلية', 'Gather original sources'],
        ['Learning', 'حوّل المفاهيم إلى أسئلة', 'Turn concepts into practice questions'],
        ['Chat', 'راجع أخطاءك باستخدام مثال جديد', 'Review mistakes with a new example']
      ]
    }, {
      id: 'slides', category: 'Design', label: ['عرض تقديمي', 'Presentation'],
      query: 'سوي عرض تقديمي', match: /عرض تقديمي|بوربوينت|شرائح|presentation|slides|powerpoint/,
      steps: [
        ['Research', 'اجمع الأدلة والأمثلة', 'Gather evidence and examples'],
        ['Writing', 'اكتب فكرة واحدة لكل شريحة', 'Write one idea per slide'],
        ['Design', 'صمّم الشرائح وراجع التباين', 'Design slides and check contrast']
      ]
    }, {
      id: 'research', category: 'Research', label: ['إعداد بحث', 'Research project'],
      query: 'أجهز بحث علمي', match: /بحث|مصادر|research|literature review/,
      steps: [
        ['Research', 'اعثر على المصادر الأصلية وتحقق منها', 'Find and verify primary sources'],
        ['Data', 'نظّم النتائج في جدول أدلة', 'Organize results in an evidence table'],
        ['Writing', 'اكتب المسودة وأدرج المراجع', 'Draft the report and cite sources']
      ]
    }, {
      id: 'marketing', category: 'Writing', label: ['حملة تسويقية', 'Marketing campaign'],
      query: 'أخطط حملة تسويق', match: /تسويق|حمله|اعلان|marketing|campaign/,
      steps: [
        ['Research', 'حدّد الجمهور واحتياجه', 'Identify the audience and their need'],
        ['Writing', 'اكتب رسالة وفكرتين للمنشور', 'Draft a message and two post ideas'],
        ['Design', 'صمّم نموذجًا بصريًا وجربه', 'Design and test one visual']
      ]
    }
  ];

  function readList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value.filter(item => typeof item === 'string').slice(0, 24) : [];
    } catch { return []; }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  const personalizationOn = () => preferences.get('atlas-personalization-off') !== '1';

  function remember(tool) {
    if (personalizationOn() && readList(interestsKey).length) {
      write(activityKey, [tool.id, ...readList(activityKey).filter(id => id !== tool.id)].slice(0, 12));
      write(viewsKey, [tool.id, ...readList(viewsKey)].slice(0, 24));
      home();
    }
  }

  function sectionHeading(container, title, description) {
    container.append(el('h2', title));
    if (description) container.append(el('p', description));
  }

  function chooseInterests() {
    const box = el('div');
    box.className = 'atlas-interest-grid';
    const selected = new Set(readList(interestsKey));
    for (const [category, tool] of new Map(tools.map(tool => [tool.category, tool]))) {
      const label = el('label');
      const check = el('input');
      check.type = 'checkbox';
      check.checked = selected.has(category);
      check.onchange = () => check.checked ? selected.add(category) : selected.delete(category);
      label.append(check, document.createTextNode(' ' + cat(tool)));
      box.append(label);
    }
    const status = el('p');
    status.setAttribute('role', 'status');
    const reset = button(t('إيقاف التخصيص ومسح السجل', 'Turn off personalization and clear history'), () => {
      if (write(interestsKey, []) && write(activityKey, []) && write(viewsKey, [])) {
        home();
        $('modal').close();
      } else status.textContent = t('تعذّر مسح التفضيلات.', 'Could not clear preferences.');
    });
    show(el('h2', t('اهتماماتك', 'Your interests')),
      el('p', t('إذا اخترت مجالاتك، يحفظ أطلس صفحات الأدوات التي تفتحها في هذا المتصفح لتحسين الاقتراحات.',
        'If you choose interests, Atlas keeps recently opened tools in this browser to improve suggestions.')),
      box, button(t('حفظ الاهتمامات', 'Save interests'), () => {
        if (write(interestsKey, [...selected]) && (selected.size || write(activityKey, []) && write(viewsKey, []))) {
          home();
          $('modal').close();
        } else status.textContent = t('تعذّر حفظ التفضيلات.', 'Could not save preferences.');
      }), reset, status);
  }

  function home() {
    const root = $('atlas-discover');
    if (!root) return;
    root.replaceChildren();
    sectionHeading(root, t('ابدأ بما تريد إنجازه', 'Start with what you want to make'));
    const paths = el('div');
    paths.className = 'atlas-path-grid';
    for (const recipe of recipes) {
      const card = button(t(...recipe.label), () => {
        $('recommend').click();
        const form = $('content').querySelector('form');
        form.querySelector('input[type=search]').value = ar ? recipe.query : recipe.label[1];
        form.requestSubmit();
      });
      card.dataset.path = recipe.id;
      card.className = 'atlas-path';
      card.append(el('small', t(recipe.steps.length + ' مراحل', recipe.steps.length + ' stages')));
      paths.append(card);
    }
    root.append(paths);
    const discover = el('div');
    discover.className = 'atlas-picks atlas-discovery-actions';
    const clear = () => {
      const cleared = write(activityKey, []) && write(viewsKey, []);
      if (cleared) home();
      return cleared;
    };
    const actions = [
      [t('حسب المهنة', 'By role'), atlasDiscovery.browseRoles],
      [t('بدائل مجانية', 'Free alternatives'), () => atlasDiscovery.discoverAlternatives()],
      [t('أحدث الإضافات', 'Latest additions'), atlasDiscovery.latest],
      [t('شاهدتها مؤخرًا', 'Recently viewed'),
        () => atlasDiscovery.recent(readList(viewsKey).length ? readList(viewsKey) : readList(activityKey), clear)]
    ];
    for (const [label, open] of actions) {
      const action = button(label, open);
      action.disabled = !tools.length;
      discover.append(action);
    }
    root.append(discover, atlasLab.shortcuts());
    const personalized = el('section');
    personalized.className = 'atlas-personal';
    const title = el('h2', t('اختيارات لك', 'Picked for you'));
    personalized.append(title);
    const interests = personalizationOn() ? readList(interestsKey) : [];
    const projectSteps = personalizationOn() ? flowBuilder.savedProjects().flatMap(({ plan }) => plan.steps) : [];
    const projectCategories = new Set(projectSteps.map(step => step.category));
    const projectTools = new Set(projectSteps.map(step => step.tool));
    const recent = readList(activityKey);
    if (interests.length || projectCategories.size) {
      const viewed = recent.map(id => tools.find(tool => tool.id === id)).filter(Boolean);
      const frequency = new Map();
      for (const tool of viewed) frequency.set(tool.category, (frequency.get(tool.category) || 0) + 1);
      const picks = tools.filter(tool => !recent.includes(tool.id) && !projectTools.has(tool.id) && (interests.includes(tool.category) || projectCategories.has(tool.category)))
        .sort((a, b) => Number(projectCategories.has(b.category)) - Number(projectCategories.has(a.category)) || (frequency.get(b.category) || 0) - (frequency.get(a.category) || 0) ||
          Number(favorites.has(b.id)) - Number(favorites.has(a.id)) || a.name.localeCompare(b.name))
        .slice(0, 6);
      const list = el('div');
      list.className = 'atlas-picks';
      for (const tool of picks) {
        const pick = button(tool.name, () => details(tool));
        pick.append(el('small', cat(tool)));
        list.append(pick);
      }
      if (picks.length) personalized.append(list);
      if (viewed.length) {
        const resume = viewed[0];
        personalized.append(button(t('تابع مع ', 'Continue with ') + resume.name, () => details(resume)));
      }
    } else {
      personalized.append(el('p', t('اختر المجالات التي تهمك لتظهر اقتراحات مناسبة هنا.',
        'Choose your interests to get suggestions here.')));
    }
    const edit = button(t('تعديل الاهتمامات', 'Edit interests'), chooseInterests);
    edit.disabled = !tools.length;
    personalized.append(edit, button(personalizationOn() ? t('أوقف التخصيص', 'Turn personalization off') :
      t('شغّل التخصيص', 'Turn personalization on'), () => {
      preferences.set('atlas-personalization-off', personalizationOn() ? '1' : '0');
      home();
    }), button(t('امسح سجل الترشيحات', 'Clear recommendation history'), clear));
    root.append(personalized);
  }

  function resolveRecipe(query, category, results) {
    const normalized = atlasNormalizeV3(query);
    return recipes.find(recipe => (!category || category === recipe.category) && recipe.match.test(normalized))
      || recipes.find(recipe => recipe.category === (category || results[0]?.tool.category));
  }

  const deliverables = {
    Research: ['قائمة روابط وملاحظات التحقق', 'Source links and verification notes'],
    Writing: ['مسودة نص قابلة للتحرير', 'Editable draft'],
    Images: ['صور مع توثيق حق استخدامها', 'Visuals with reuse records'],
    Audio: ['ملف صوت راجعته قبل التصدير', 'Reviewed audio track'],
    Video: ['فيديو مراجع ونسخة مشروع قابلة للتعديل', 'Reviewed video and editable project'],
    Code: ['نسخة تجريبية ونتائج الاختبار', 'Prototype and test results'],
    Design: ['تصميم قابل للمراجعة على الهاتف والكمبيوتر', 'Design checked on mobile and desktop'],
    Learning: ['أسئلة تدريب وإجابات راجعتها', 'Practice questions and checked answers'],
    Data: ['جدول أدلة أو نتائج منظمة', 'Evidence table or structured findings']
  };

  function plan(query, category, freeOnly, results, accepts = () => true) {
    const recipe = resolveRecipe(query, category, results);
    const base = category || results[0]?.tool.category;
    const tasks = recipe?.steps || (ar ? workflows : enSteps)[base]?.map(step => [base, step, step]);
    if (!tasks?.length) return null;
    return {
      title: query.trim().slice(0, 200) || (recipe ? t(...recipe.label) : cat(results[0]?.tool || tools.find(tool => tool.category === base))),
      category: recipe?.category || base,
      freeOnly,
      steps: tasks.map(([category, arLabel, enLabel], index) => {
        const title = t(arLabel, enLabel);
        const ranked = rankAdvisor(title, category, freeOnly, accepts);
        const tool = ranked[0]?.tool || tools.find(candidate => candidate.category === category &&
          (!freeOnly || verifiedPrice(candidate)?.[3] === true) && accepts(candidate));
        const output = deliverables[category] ? t(...deliverables[category]) : title;
        const input = index === 0 ? t('وصف الهدف أو عينة قصيرة', 'Project brief or a short sample') :
          t('مخرجات المرحلة السابقة', 'Output of the preceding stage');
        return { title, category, tool, output, input, keywords: ranked[0]?.matches || [] };
      })
    };
  }

  function editableSteps(value) {
    return value.steps.map((step, index) => ({
      id: 'stage-' + (index + 1), dependsOn: index ? 'stage-' + index : '',
      title: step.title, category: step.category, tool: step.tool?.id || '', done: false,
      input: step.input, output: step.output
    }));
  }

  function renderPlan(value) {
    const section = el('section');
    section.className = 'profile-section atlas-plan';
    const gaps = value.steps.filter(step => !step.tool).length;
    sectionHeading(section, t('مسار التنفيذ', 'Workflow plan'));
    if (value.freeOnly && gaps) section.append(el('p', t(
      `لا توجد خطة مجانية موثقة لـ ${gaps} من ${value.steps.length} مراحل. يمكنك تنفيذها يدويًا.`,
      `${gaps} of ${value.steps.length} stages lack a verified free plan. You can complete those stages manually.`
    )));
    const list = el('ol');
    for (const step of value.steps) {
      const item = el('li');
      item.append(el('strong', step.title),
        el('small', t('المدخل: ', 'Input: ') + step.input),
        el('small', t('المخرج: ', 'Output: ') + step.output));
      if (step.tool) {
        const action = button(step.tool.name, () => details(step.tool));
        const price = verifiedPrice(step.tool);
        const reason = step.keywords.length ? t('مطابقة مع المهمة: ', 'Matches this stage: ') + step.keywords.join('، ') :
          t('اختيرت من مجال المرحلة: ', 'Selected from this stage category: ') + cat(step.tool);
        item.append(action, el('small', reason));
        if (price?.[5]) item.append(el('small', t(price[5], price[6])));
      } else item.append(el('small', t('تنفيذ يدوي', 'Manual step')));
      list.append(item);
    }
    const storageStatus = el('p');
    storageStatus.setAttribute('role', 'status');
    const handoff = button(t('افتح المسار في الاستوديو', 'Open plan in Studio'), () => {
      const draft = { ...value, steps: value.steps.map(({ title, category, tool, output }) =>
        ({ title: title + ' · ' + output, category, tool: tool?.id || '' })) };
      if (write(draftKey, draft)) location.assign('./studio-v3.html#advisor');
      else storageStatus.textContent = t('تعذّر نقل الخطة عبر تخزين المتصفح.', 'Browser storage could not transfer the plan.');
    });
    const stack = button(t('عدّل حزمة الأدوات', 'Edit tool stack'), () => flowBuilder.open({
      title: value.title,
      steps: editableSteps(value)
    }));
    section.append(list, stack, handoff, storageStatus);
    return section;
  }

  function trial(tool) {
    const section = el('details');
    section.className = 'profile-section';
    const title = t('تجربة موجهة للأداة', 'Guided tool trial');
    section.append(el('summary', title));
    const steps = (ar ? workflows : enSteps)[tool.category] || [];
    const checks = [];
    const progress = el('output');
    const update = () => { progress.textContent = t('خطوات مكتملة: ', 'Steps completed: ') +
      checks.filter(check => check.checked).length + ' / ' + checks.length; };
    for (const step of steps) {
      const label = el('label');
      const check = el('input');
      check.type = 'checkbox';
      check.onchange = update;
      checks.push(check);
      label.append(check, document.createTextNode(' ' + step));
      section.append(label);
    }
    update();
    section.append(el('p', t('ابدأ بعينة صغيرة، ثم دع النتيجة تحدد إن كانت الأداة تناسب مشروعك.',
      'Start with a small sample and use the result to decide whether the tool fits your project.')), progress, link(tool));
    return section;
  }

  document.addEventListener('atlas-workspace-change', () => { if (personalizationOn()) home(); });
  return { home, remember, plan, renderPlan, trial, editableSteps };
})();
