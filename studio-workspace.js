'use strict';

const studioWorkspace = (() => {
  const inbox = 'atlas-studio-inbox-v1';
  const templates = {
    Code: ['ابنِ نموذجًا أوليًا لـ {goal}. اذكر الافتراضات، ثم أعط خطوات واختبارات قبول.', 'Prototype {goal}. State assumptions, then provide implementation steps and acceptance tests.'],
    Design: ['صمّم مفهومًا لـ {goal}. اقترح تسلسلًا بصريًا ومعايير لاختبار الوضوح.', 'Design a concept for {goal}. Propose visual hierarchy and criteria for testing clarity.'],
    Research: ['حدّد سؤال البحث لـ {goal}. اقترح كلمات بحث، ثم افصل الأدلة عن الاستنتاجات.', 'Define a research question for {goal}. Suggest search terms and distinguish evidence from conclusions.'],
    Learning: ['اشرح {goal} بمثال واحد، ثم اطرح أسئلة تدريب مع الإجابات في قسم مستقل.', 'Explain {goal} with an example, then give practice questions with answers in a separate section.'],
    Writing: ['جهّز مخططًا لـ {goal}. حدّد الجمهور والنبرة، واكتب مسودة قصيرة للمراجعة.', 'Outline {goal}. Establish audience and tone, then write a short draft for review.']
  };

  const scope = () => cloudUser ? 'account:' + cloudUser.id : 'guest';
  const storageKey = name => 'atlas-studio-workspace-v1:' + scope() + ':' + name;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  function draft() {
    const workflow = location.hash === '#workflow';
    if (!workflow && location.hash !== '#advisor') return null;
    const key = workflow ? 'atlas-workflow-inbox-v1' : inbox;
    const value = read(key, null);
    if (!value || typeof value.title !== 'string' || !value.title.trim() || !Array.isArray(value.steps)) return null;
    const steps = value.steps.slice(0,12).filter(step => step && typeof step.title === 'string' && step.title.trim())
      .map(step => ({
        done: workflow && step.done === true,
        title: step.title.trim().slice(0, 160),
        tool: typeof step.tool === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(step.tool) ? step.tool.slice(0, 80) : ''
      }));
    if (!steps.length) return null;
    return { key, workflow, snapshot: JSON.stringify(value), title: value.title.trim().slice(0, 200), category: value.category, steps };
  }

  function notes(project) {
    const details = el('details');
    const title = tr('ملاحظات المشروع', 'Project notes');
    const key = storageKey('notes:' + project.id);
    const input = el('textarea');
    input.setAttribute('aria-label', title);
    input.maxLength = 4000;
    input.rows = 3;
    const saved = read(key, '');
    input.value = typeof saved === 'string' ? saved : '';
    const status = el('small', tr('تُحفظ الملاحظات على هذا المتصفح.', 'Notes are stored in this browser.'));
    status.setAttribute('role', 'status');
    input.onchange = () => {
      if (key !== storageKey('notes:' + project.id)) return;
      status.textContent = write(key, input.value)
        ? tr('تم حفظ الملاحظات محليًا.', 'Notes saved locally.')
        : tr('تعذّر حفظ الملاحظات.', 'Could not save notes.');
    };
    details.append(el('summary', title), input, status);
    return details;
  }

  function renderInbox() {
    const panel = $('advisor-inbox');
    if (!panel) return;
    const received = draft();
    panel.hidden = !received;
    panel.replaceChildren();
    if (!received) return;
    const list = el('ol');
    for (const step of received.steps) list.append(el('li', step.title));
    const feedback = el('p');
    feedback.setAttribute('role', 'status');
    const receive = btn(tr('حفظ كمشروع محلي', 'Save as a local project'), () => {
      if (cloudUser) {
        feedback.textContent = tr('سجّل الخروج لحفظ هذا المشروع محليًا، أو احتفظ بالمسار هنا لوقت لاحق.',
          'Sign out to save this as a local project, or keep the plan here for later.');
        return;
      }
      if (JSON.stringify(read(received.key, null)) !== received.snapshot) {
        feedback.textContent = tr('تغيّرت المسودة. أعد تحميل الصفحة.', 'Draft changed. Reload the page.');
        return;
      }
      const current = read('atlas-studio-v1', []);
      const field = Object.hasOwn(fields, received.category) ? received.category : 'Writing';
      const project = {
        id: crypto.randomUUID(), goal: received.title, field,
        steps: received.steps.map(step => step.title), done: received.steps.map(step => step.done),
        tools: [...new Set(received.steps.map(step => step.tool).filter(Boolean))],
        updated: new Date().toISOString()
      };
      const updated = [...(Array.isArray(current) ? current : []), project];
      if (!write('atlas-studio-v1', updated)) {
        feedback.textContent = tr('تعذّر حفظ المشروع. ما زال المسار متاحًا.', 'Could not save the project. The plan is still available.');
        return;
      }
      projects = updated.filter(item => item && typeof item.goal === 'string' && Object.hasOwn(fields, item.field) &&
        Array.isArray(item.steps) && Array.isArray(item.done));
      try { localStorage.removeItem(received.key); } catch {}
      history.replaceState(null, '', location.pathname + location.search);
      renderProjects();
      $('projects').scrollIntoView({ block: 'start' });
    });
    panel.append(el('h2', received.workflow ? tr('نسخة من محرر المسارات', 'Workflow editor copy') : tr('مسار من مستشار أطلس', 'Plan from Atlas Advisor')),
      el('p', received.title), list, receive, feedback);
  }

  let refreshCollections = () => {};
  function renderPrompts() {
    const root = $('prompt-workspace');
    if (!root) return;
    const key = storageKey('prompts');
    root.replaceChildren();
    const category = el('select');
    category.setAttribute('aria-label', tr('قالب البرومبت', 'Prompt template'));
    for (const field of Object.keys(templates)) {
      category.add(new Option(tr(fields[field][0], field), field));
    }
    const goal = el('input');
    goal.maxLength = 240;
    goal.placeholder = tr('موضوع القالب أو هدفه', 'Template topic or goal');
    goal.setAttribute('aria-label', goal.placeholder);
    const search = el('input');
    search.type = 'search';
    search.placeholder = tr('ابحث في البرومبتات المحفوظة', 'Search saved prompts');
    search.setAttribute('aria-label', search.placeholder);
    const status = el('p');
    status.setAttribute('role', 'status');
    const list = el('div');
    list.className = 'studio-prompt-saved';
    const collection = el('select');
    collection.id = 'prompt-collection';
    collection.setAttribute('aria-label', tr('مجموعة المشروع', 'Project collection'));
    const names = new Map();
    refreshCollections = () => {
      if (key !== storageKey('prompts')) return;
      const selected = collection.value;
      names.clear();
      collection.replaceChildren(new Option(tr('كل البرومبتات', 'All prompts'), ''));
      for (const project of projects) {
        if (!project.id) continue;
        const id = String(project.id);
        names.set(id, project.goal);
        collection.add(new Option(project.goal, id));
      }
      if (names.has(selected)) collection.value = selected;
      update();
    };
    collection.onchange = update;
    function records() {
      const saved = read(key, []);
      return Array.isArray(saved) ? saved.filter(item => item && typeof item.text === 'string' &&
        typeof item.title === 'string' && typeof item.id === 'string').slice(0, 30) : [];
    }
    function update() {
      list.replaceChildren();
      const needle = search.value.trim().toLowerCase();
      for (const item of records().filter(entry => (entry.title + ' ' + entry.text).toLowerCase().includes(needle))) {
        if (collection.value && item.project !== collection.value) continue;
        const row = el('div');
        row.className = 'bar';
        if (names.has(item.project)) row.append(el('small', names.get(item.project)));
        row.append(btn(item.title, () => {
          $('prompt').value = item.text;
          $('prompt').focus();
        }), btn(tr('حذف البرومبت', 'Remove prompt'), () => {
          if (key !== storageKey('prompts')) return;
          if (write(key, records().filter(entry => entry.id !== item.id))) update();
          else status.textContent = tr('تعذّر حذف البرومبت.', 'Could not remove prompt.');
        }));
        list.append(row);
      }
    }
    search.oninput = update;
    root.append(el('h3', tr('قوالب ومكتبة محلية', 'Templates and local library')),
      el('p', tr('احفظ البرومبتات على هذا المتصفح للرجوع إليها.', 'Keep prompts in this browser for later.')),
      el('label', tr('اختر مشروعًا لحفظ برومبتاته وعرضها', 'Choose a project to save and view its prompts')),
      collection, category, goal, btn(tr('استخدم القالب', 'Use template'), () => {
        if (!goal.value.trim()) { goal.focus(); return; }
        $('prompt').value = tr(...templates[category.value]).replace('{goal}', () => goal.value.trim());
        $('prompt').focus();
      }), btn(tr('احفظ البرومبت محليًا', 'Save prompt locally'), () => {
        if (key !== storageKey('prompts')) return;
        const value = $('prompt').value.trim().slice(0, 5000);
        if (!value) { $('prompt').focus(); return; }
        const saved = records();
        if (saved.some(item => item.text === value && (names.has(item.project) ? item.project : '') === collection.value)) {
          status.textContent = tr('هذا البرومبت موجود بالفعل.', 'This prompt is already saved.');
          return;
        }
        if (saved.length >= 30) {
          status.textContent = tr('المكتبة ممتلئة. احذف برومبتًا قبل حفظ آخر.', 'The library is full. Remove an existing prompt before saving another.');
          return;
        }
        const item = { id: crypto.randomUUID(), project: collection.value, title: goal.value.trim() || value.slice(0, 65), text: value };
        status.textContent = write(key, [item, ...saved])
          ? tr('تم حفظ البرومبت.', 'Prompt saved.')
          : tr('تعذّر حفظ البرومبت.', 'Could not save prompt.');
        update();
      }), search, list, status);
    root.querySelector('label').htmlFor = collection.id;
    refreshCollections();
  }

  function filters() {
    const projectSearch = $('project-search');
    const state = $('project-state');
    const previous = state.value;
    const placeholder = tr('ابحث في المشاريع والمهام', 'Search projects and tasks');
    projectSearch.placeholder = placeholder;
    projectSearch.setAttribute('aria-label', placeholder);
    state.setAttribute('aria-label', tr('حالة المشروع', 'Project status'));
    state.replaceChildren(new Option(tr('جميع المشاريع', 'All projects'), ''),
      new Option(tr('قيد العمل', 'In progress'), 'active'), new Option(tr('مكتملة', 'Completed'), 'complete'),
      new Option(tr('متأخرة', 'Overdue'), 'overdue'), new Option(tr('تستحق خلال 7 أيام', 'Due within 7 days'), 'soon'));
    state.value = previous;
    projectSearch.oninput = state.onchange = renderProjects;
  }

  function deadlineStatus(project) {
    if (percent(project) === 100 || typeof project.deadline !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(project.deadline)) return '';
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const days = (Date.parse(project.deadline) - today) / 86400000;
    return days < 0 ? 'overdue' : days <= 7 ? 'soon' : '';
  }

  function deadlineText(project) {
    const state = deadlineStatus(project);
    if (state === 'overdue') return tr('متأخر · ', 'Overdue · ');
    if (state === 'soon') return tr('يستحق خلال 7 أيام · ', 'Due within 7 days · ');
    return '';
  }

  function matches(project) {
    const query = $('project-search').value.trim().toLowerCase();
    const state = $('project-state').value;
    const finished = percent(project) === 100;
    const match = !state || (state === 'complete' && finished) ||
      (state === 'active' && !finished) || state === deadlineStatus(project);
    return match && (!query || [project.goal, ...project.steps].join(' ').toLowerCase().includes(query));
  }

  function toolLinks(project) {
    const list = el('div');
    list.className = 'bar';
    const ids = Array.isArray(project.tools) ? project.tools : [];
    for (const id of new Set(ids.slice(0, 12))) {
      if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) continue;
      const anchor = el('a', tools.find(tool => tool.id === id)?.name || id);
      anchor.href = './?tool=' + encodeURIComponent(id);
      list.append(anchor);
    }
    return list;
  }

  return { notes, renderInbox, renderPrompts, refreshCollections: () => refreshCollections(), filters, matches, toolLinks, deadlineText };
})();
