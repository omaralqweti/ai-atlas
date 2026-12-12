'use strict';

const workflowLogic = (() => {
  const lanes = ['todo', 'doing', 'done'];
  function allowsDependency(steps, stepId, prerequisite) {
    if (!prerequisite) return true;
    const lookup = new Map(steps.map(step => [step.id, step]));
    const seen = new Set([stepId]);
    for (let id = prerequisite; id; id = lookup.get(id)?.dependsOn) {
      if (!lookup.has(id) || seen.has(id)) return false;
      seen.add(id);
    }
    return true;
  }

  function canTransition(steps, step, lane) {
    if (!lanes.includes(lane)) return false;
    const prerequisite = steps.find(item => item.id === step.dependsOn);
    return !(lane !== 'todo' && prerequisite && prerequisite.status !== 'done') &&
      !(lane !== 'done' && steps.some(item => item.dependsOn === step.id && item.status !== 'todo'));
  }

  function schedule(steps, today) {
    const open = steps.filter(step => !step.done);
    const blocked = open.filter(step => !canTransition(steps, step, 'doing'));
    const ready = open.filter(step => !blocked.includes(step))
      .sort((a,b) => (a.due || '9999-12-31').localeCompare(b.due || '9999-12-31'));
    return {
      overdue: open.filter(step => step.due && step.due < today).length,
      today: open.filter(step => step.due === today).length,
      undated: open.filter(step => !step.due).length,
      blocked: blocked.length,
      next: ready[0]?.title || ''
    };
  }

  function publicPlan(plan) {
    return { title: plan.title, steps: plan.steps.map(({ id, title, category, tool, done, due, status, dependsOn }) =>
      ({ id, title, category, tool, done, due, status, dependsOn })) };
  }
  return { lanes, allowsDependency, canTransition, publicPlan, schedule };
})();

const flowBuilder = (() => {
  const key = 'atlas-workflow-projects-v1';
  const MAX_STEPS = 12;
  const MAX_PROJECTS = 30;
  const create = () => ({ title: '', steps: [] });
  const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  let workspace, snapshot, loading;

  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value ? value : '';
  }

  function normalize(value) {
    if (!value || typeof value.title !== 'string' || !Array.isArray(value.steps)) return null;
    const usedIds = new Set();
    const steps = value.steps.slice(0, MAX_STEPS).filter(step =>
      step && typeof step.title === 'string' && typeof step.category === 'string'
    ).map((step, index) => {
      let id = typeof step.id === 'string' && validId.test(step.id) && step.id.length <= 80 ? step.id : '';
      if (!id || usedIds.has(id)) {
        id = 'step-' + (index + 1);
        while (usedIds.has(id)) id = 'local-' + id;
      }
      usedIds.add(id);
      const status = workflowLogic.lanes.includes(step.status) ? step.status : step.done === true ? 'done' : 'todo';
      return {
        id, status, done: status === 'done', title: step.title.slice(0, 120),
        category: Object.hasOwn(enSteps, step.category) ? step.category : 'Chat',
        tool: typeof step.tool === 'string' && validId.test(step.tool) ? step.tool.slice(0, 80) : '',
        due: validDate(step.due),
        dependsOn: typeof step.dependsOn === 'string' ? step.dependsOn.slice(0, 80) : '',
        input: typeof step.input === 'string' ? step.input.slice(0, 500) : '',
        output: typeof step.output === 'string' ? step.output.slice(0, 500) : ''
      };
    });
    for (const step of steps) {
      if (!workflowLogic.allowsDependency(steps, step.id, step.dependsOn)) step.dependsOn = '';
    }
    for (let i = 0; i < steps.length; i++) for (const step of steps) {
      if (step.dependsOn && steps.find(item => item.id === step.dependsOn)?.status !== 'done') {
        step.status = 'todo';
        step.done = false;
      }
    }
    return { title: value.title.slice(0, 120), steps,
      group: typeof value.group === 'string' ? value.group.slice(0, 60) : '',
      notes: typeof value.notes === 'string' ? value.notes.slice(0, 4000) : '' };
  }

  function savedProjects() {
    if (snapshot) return snapshot;
    if (preferences.get(key + ':indexed')) {
      loadProjects().catch(() => {});
      return [];
    }
    return personalList(key).filter(row => row && typeof row.id === 'string' && normalize(row.plan))
      .slice(0, MAX_PROJECTS);
  }
  function storage() {
    workspace ??= import('./atlas-workspace-store.js?v=1')
      .then(({ createWorkspaceStore }) => createWorkspaceStore(key, normalize, MAX_PROJECTS))
      .catch(error => { workspace = undefined; throw error; });
    return workspace;
  }
  function updateSnapshot(rows) {
    snapshot = rows;
    document.dispatchEvent(new Event('atlas-workspace-change'));
    return rows;
  }
  function loadProjects() {
    loading ??= storage().then(store => store.load()).then(updateSnapshot)
      .finally(() => { loading = undefined; });
    return loading;
  }

  function fromLink() {
    const encoded = new URLSearchParams(location.hash.slice(1)).get('workflow');
    if (!encoded || encoded.length > 12000) return null;
    try { return normalize(JSON.parse(encoded)); } catch { return null; }
  }

  function open(shared) {
    let currentId = null;
    let revision = null;
    let hydrated = false;
    let busy = false;
    let plan = normalize(shared) || create();
    const root = el('div');
    root.className = 'flow-builder';
    const projectSelect = el('select');
    projectSelect.setAttribute('aria-label', t('المشاريع المحفوظة', 'Saved workflows'));
    const projectSearch = el('input');
    projectSearch.type = 'search';
    projectSearch.maxLength = 120;
    projectSearch.placeholder = t('ابحث في المشاريع المحفوظة', 'Search saved projects');
    projectSearch.setAttribute('aria-label', projectSearch.placeholder);
    projectSearch.oninput = () => updateProjects();
    const title = el('input');
    title.maxLength = 120;
    title.placeholder = t('اسم سير العمل', 'Workflow name');
    title.setAttribute('aria-label', title.placeholder);
    title.oninput = () => { plan.title = title.value; };
    const group = el('input');
    group.maxLength = 60;
    group.placeholder = t('مجموعة المشروع', 'Project group');
    group.setAttribute('aria-label', group.placeholder);
    group.oninput = () => { plan.group = group.value; };
    const notes = el('textarea');
    notes.maxLength = 4000;
    notes.placeholder = t('ملاحظات خاصة', 'Private notes');
    notes.setAttribute('aria-label', notes.placeholder);
    notes.oninput = () => { plan.notes = notes.value; };
    const progress = el('output');
    const updateProgress = () => {
      const done = plan.steps.filter(step => step.done).length;
      progress.textContent = done + '/' + plan.steps.length + ' · ' +
        (plan.steps.length ? Math.round(done / plan.steps.length * 100) : 0) + '%';
    };
    const board = el('div');
    board.className = 'workflow-board';
    board.hidden = true;
    const laneNames = new Map([
      ['todo', t('للعمل', 'To do')], ['doing', t('قيد التنفيذ', 'In progress')], ['done', t('مكتملة', 'Done')]
    ]);
    function transition(step, lane) {
      if (!workflowLogic.canTransition(plan.steps, step, lane)) {
        status.textContent = t('أكمل المتطلب أولًا، أو أعد المهام المعتمدة إلى قائمة العمل قبل التراجع.',
          'Complete the prerequisite first, or move dependent tasks back to To do before undoing this step.');
        return false;
      }
      step.status = lane;
      step.done = lane === 'done';
      status.textContent = '';
      return true;
    }
    function drawBoard() {
      if (board.hidden) return;
      board.replaceChildren();
      for (const [key, name] of laneNames) {
        const lane = el('section');
        const items = plan.steps.filter(step => step.status === key);
        lane.append(el('h3', name + ' · ' + items.length));
        for (const step of items) {
          const item = el('label', step.title || t('خطوة بلا عنوان', 'Untitled step'));
          const select = el('select');
          select.setAttribute('aria-label', t('حالة ', 'Status for ') + step.title);
          for (const [value, label] of laneNames) select.add(new Option(label, value));
          select.value = key;
          select.onchange = () => {
            if (transition(step, select.value)) { draw(); toggleBoard.focus(); }
            else select.value = key;
          };
          item.append(select);
          lane.append(item);
        }
        board.append(lane);
      }
    }
    const toggleBoard = button(t('لوحة المهام', 'Task board'), () => {
      board.hidden = !board.hidden;
      steps.hidden = !board.hidden;
      toggleBoard.setAttribute('aria-expanded', String(!board.hidden));
      drawBoard();
    });
    toggleBoard.setAttribute('aria-expanded', 'false');
    const timeline = el('ol');
    timeline.hidden = true;
    const report = el('p');
    report.className = 'workflow-report';
    report.hidden = true;
    function scheduleReport() {
      const now = new Date();
      const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0,10);
      const data = workflowLogic.schedule(plan.steps, today);
      const items = [
        t('متأخرة', 'Overdue') + ' ' + data.overdue,
        t('موعدها اليوم', 'Due today') + ' ' + data.today,
        t('بلا موعد', 'Unscheduled') + ' ' + data.undated,
        t('تنتظر متطلبًا', 'Blocked') + ' ' + data.blocked
      ];
      if (data.next) items.push(t('الخطوة المتاحة التالية — ', 'Next available step — ') + data.next);
      return items.join(' · ');
    }
    const toggleTimeline = button(t('الجدول الزمني', 'Timeline'), () => {
      timeline.hidden = !timeline.hidden;
      toggleTimeline.setAttribute('aria-expanded', String(!timeline.hidden));
      drawTimeline();
    });
    toggleTimeline.setAttribute('aria-expanded', 'false');
    function drawTimeline() {
      report.hidden = timeline.hidden;
      if (timeline.hidden) return;
      report.textContent = scheduleReport();
      const scheduled = plan.steps.filter(step => step.due).sort((a,b) => a.due.localeCompare(b.due));
      timeline.replaceChildren();
      for (const step of scheduled) {
        const row = el('li');
        const date = el('time', step.due);
        date.dateTime = step.due;
        row.append(date, document.createTextNode(' · ' + step.title + (step.done ? ' ✓' : '')));
        const prerequisite = plan.steps.find(item => item.id === step.dependsOn);
        if (prerequisite?.due && prerequisite.due > step.due) row.append(el('small',
          t(' · يبدأ قبل موعد متطلبه: ', ' · Due before its prerequisite: ') + prerequisite.title));
        timeline.append(row);
      }
      if (!scheduled.length) timeline.append(el('li', t('حدّد تاريخًا لمهمة لعرضها هنا.', 'Set a task due date to see it here.')));
    }
    const map = el('ol');
    map.className = 'workflow-dependencies';
    map.hidden = true;
    map.setAttribute('aria-label', t('خريطة الاعتماديات', 'Dependency map'));
    const showMap = button(t('خريطة الاعتماديات', 'Dependency map'), () => {
      map.hidden = !map.hidden;
      showMap.setAttribute('aria-expanded', String(!map.hidden));
      drawMap();
    });
    showMap.setAttribute('aria-expanded', 'false');
    function drawMap() {
      if (map.hidden) return;
      const branches = new Map();
      for (const step of plan.steps) {
        const parent = step.dependsOn || '';
        if (!branches.has(parent)) branches.set(parent, []);
        branches.get(parent).push(step);
      }
      function branch(parent) {
        return (branches.get(parent) || []).map(step => {
          const item = el('li');
          const title = step.title || t('خطوة بلا عنوان', 'Untitled step');
          item.append(button(title + ' · ' + laneNames.get(step.status), () => {
            if (!board.hidden) toggleBoard.click();
            steps.children[plan.steps.indexOf(step)]?.querySelector('input')?.focus();
          }));
          if (branches.has(step.id)) {
            const children = el('ol');
            children.append(...branch(step.id));
            item.append(children);
          }
          return item;
        });
      }
      map.replaceChildren(...branch(''));
      if (!map.children.length) map.append(el('li', t('أضف خطوات واعتماديات لعرضها هنا.', 'Add steps and dependencies to map them here.')));
    }
    const steps = el('ol');
    steps.className = 'flow-steps';
    const status = el('p');
    status.setAttribute('role', 'status');
    const shareField = el('input');
    shareField.type = 'url';
    shareField.hidden = true;
    shareField.readOnly = true;
    shareField.setAttribute('aria-label', t('رابط مشاركة الخطة', 'Share workflow link'));

    function updateProjects() {
      projectSelect.replaceChildren(new Option(t('مشروع جديد', 'New workflow'), ''));
      const groups = new Map();
      const query = normalizeSearch(projectSearch.value);
      for (const { id, plan: saved } of savedProjects()) {
        if (query && id !== currentId && !normalizeSearch([saved.title, saved.group, ...saved.steps.map(item => item.title)].join(' ')).includes(query)) continue;
        if (!saved.group) { projectSelect.add(new Option(saved.title, id)); continue; }
        if (!groups.has(saved.group)) {
          const cluster = el('optgroup');
          cluster.label = saved.group;
          projectSelect.append(cluster);
          groups.set(saved.group, cluster);
        }
        groups.get(saved.group).append(new Option(saved.title, id));
      }
      projectSelect.value = currentId || '';
    }

    function draw() {
      title.value = plan.title;
      group.value = plan.group || '';
      notes.value = plan.notes || '';
      updateProgress();
      shareField.hidden = true;
      steps.replaceChildren();
      plan.steps.forEach((step, index) => {
        const row = el('li');
        row.className = 'profile-section';
        row.dataset.stepIndex = String(index);
        const name = el('input');
        name.maxLength = 120;
        name.value = step.title;
        name.setAttribute('aria-label', t('اسم الخطوة ', 'Step name ') + (index + 1));
        name.oninput = () => {
          step.title = name.value;
          drawTimeline();
          drawMap();
          for (const picker of steps.querySelectorAll('select[data-dependency]')) {
            const option = [...picker.options].find(item => item.value === step.id);
            if (option) option.textContent = step.title || (index + 1).toString();
          }
        };
        const category = el('select');
        category.setAttribute('aria-label', t('مجال الخطوة ', 'Step category ') + (index + 1));
        const catalog = new Map(tools.map(tool => [tool.category, tool]));
        for (const value of Object.keys(enSteps)) {
          category.add(new Option(catalog.has(value) ? cat(catalog.get(value)) : value, value));
        }
        category.value = step.category;
        category.onchange = () => {
          step.category = category.value;
          step.tool = '';
          draw();
          steps.children[index].querySelectorAll('select')[0].focus();
        };
        const toolPicker = el('select');
        toolPicker.setAttribute('aria-label', t('أداة الخطوة ', 'Step tool ') + (index + 1));
        const candidates = tools.filter(tool => tool.category === step.category)
          .sort((a, b) => a.name.localeCompare(b.name));
        toolPicker.add(new Option(t('اختر أداة', 'Choose a tool'), ''));
        for (const tool of candidates) toolPicker.add(new Option(tool.name, tool.id));
        toolPicker.value = step.tool;
        toolPicker.onchange = () => {
          step.tool = toolPicker.value;
          draw();
          steps.children[index].querySelectorAll('select')[1].focus();
        };
        const tool = candidates.find(item => item.id === step.tool);
        const alternatives = candidates.filter(item => item.id !== step.tool && verifiedPrice(item)?.[3]).slice(0, 3);
        const completed = el('input');
        completed.type = 'checkbox';
        completed.checked = step.done;
        completed.onchange = () => {
          if (!transition(step, completed.checked ? 'done' : 'todo')) completed.checked = step.done;
          updateProgress();
          drawTimeline();
        };
        const done = el('label');
        done.append(completed, document.createTextNode(t(' اكتملت الخطوة', ' Step complete')));
        function moveTo(target) {
          if (target === index || target < 0 || target >= plan.steps.length) return;
          const [moved] = plan.steps.splice(index, 1);
          plan.steps.splice(target, 0, moved);
          draw();
          steps.children[target].querySelector('input').focus();
        }
        const move = offset => moveTo(index + offset);
        const up = button(t('لأعلى', 'Move up'), () => move(-1));
        const down = button(t('لأسفل', 'Move down'), () => move(1));
        up.disabled = index === 0;
        down.disabled = index === plan.steps.length - 1;
        const due = el('input');
        due.type = 'date';
        due.value = step.due || '';
        due.setAttribute('aria-label', t('موعد الخطوة ', 'Step due date ') + (index + 1));
        due.onchange = () => { step.due = validDate(due.value); drawTimeline(); };
        const dependency = el('select');
        dependency.dataset.dependency = '';
        dependency.setAttribute('aria-label', t('المتطلب السابق للخطوة ', 'Prerequisite for step ') + (index + 1));
        dependency.add(new Option(t('بلا متطلب سابق', 'No prerequisite'), ''));
        plan.steps.forEach((item, i) => {
          if (item !== step) dependency.add(new Option(item.title || String(i + 1), item.id));
        });
        dependency.value = step.dependsOn || '';
        dependency.onchange = () => {
          const prerequisite = plan.steps.find(item => item.id === dependency.value);
          if (!workflowLogic.allowsDependency(plan.steps, step.id, dependency.value) ||
              (prerequisite && step.status !== 'todo' && prerequisite.status !== 'done')) {
            dependency.value = step.dependsOn || '';
            status.textContent = t('هذا المتطلب ينشئ حلقة أو يمنع خطوة بدأت بالفعل.',
              'This prerequisite creates a cycle or blocks a task that has already started.');
            return;
          }
          step.dependsOn = dependency.value;
          status.textContent = '';
          drawTimeline();
          drawMap();
        };
        const details = el('details');
        details.append(el('summary', t('المدخلات والمخرجات الخاصة', 'Private inputs and outputs')));
        for (const [key, name] of [['input', t('المدخل', 'Input')], ['output', t('المخرج', 'Output')]]) {
          const label = el('label', name);
          const area = el('textarea');
          area.maxLength = 500;
          area.value = step[key] || '';
          area.oninput = () => { step[key] = area.value; };
          label.append(area);
          details.append(label);
        }
        const handle = el('span', '↕');
        handle.className = 'workflow-drag-handle';
        handle.title = t('اسحب لترتيب الخطوة', 'Drag to reorder the step');
        handle.setAttribute('aria-hidden', 'true');
        let pointer, hovered, startY, lastX, lastY, frame, dragging;
        const dialog = steps.closest('dialog') || $('modal');
        function reset() {
          cancelAnimationFrame(frame);
          frame = undefined;
          hovered?.removeAttribute('data-workflow-drop');
          hovered = pointer = undefined;
          dragging = false;
        }
        function targetAt(x, y) {
          const node = document.elementFromPoint(x, y)?.closest('[data-step-index]');
          return node?.parentElement === steps && node !== row ? node : undefined;
        }
        function updateTarget() {
          frame = undefined;
          if (!handle.isConnected || !dialog.open) return reset();
          const target = targetAt(lastX, lastY);
          if (target !== hovered) {
            hovered?.removeAttribute('data-workflow-drop');
            hovered = target;
            hovered?.setAttribute('data-workflow-drop', '');
          }
          const box = dialog.getBoundingClientRect();
          if (lastX < box.left || lastX > box.right || lastY < box.top || lastY > box.bottom) return;
          const edge = 56;
          const top = lastY - box.top;
          const bottom = box.bottom - lastY;
          const delta = top < edge ? -Math.ceil((edge - top) / 3) :
            bottom < edge ? Math.ceil((edge - bottom) / 3) : 0;
          const previous = dialog.scrollTop;
          if (delta) dialog.scrollTop += delta;
          if (dialog.scrollTop !== previous) frame = requestAnimationFrame(updateTarget);
        }
        handle.onpointerdown = event => {
          if (!event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          pointer = event.pointerId;
          startY = event.clientY;
          handle.setPointerCapture(pointer);
        };
        handle.onpointermove = event => {
          if (event.pointerId !== pointer) return;
          dragging ||= Math.abs(event.clientY - startY) >= 8;
          if (!dragging) return;
          lastX = event.clientX;
          lastY = event.clientY;
          if (frame === undefined) frame = requestAnimationFrame(updateTarget);
        };
        handle.onpointerup = event => {
          if (event.pointerId !== pointer) return;
          const target = dragging && targetAt(event.clientX, event.clientY);
          reset();
          if (target) moveTo(Number(target.dataset.stepIndex));
        };
        handle.onpointercancel = handle.onlostpointercapture = reset;
        row.append(handle, name, category, toolPicker, due, dependency, done, details);
        if (tool) row.append(link(tool));
        const free = el('div');
        free.append(el('small', t('بدائل مجانية موثقة', 'Verified free alternatives')));
        if (!alternatives.length) free.append(el('p', t('لا توجد بدائل موثقة في هذا المجال.', 'No verified alternatives in this category.')));
        for (const alternative of alternatives) {
          const official = link(alternative);
          official.textContent = alternative.name;
          free.append(official);
        }
        row.append(free, up, down, button(t('حذف الخطوة', 'Remove step'), () => {
          plan.steps.splice(index, 1);
          for (const item of plan.steps) if (item.dependsOn === step.id) item.dependsOn = '';
          draw();
          (steps.children[index]?.querySelector('input') || add).focus();
        }));
        steps.append(row);
      });
      drawBoard();
      drawTimeline();
      drawMap();
      add.disabled = plan.steps.length >= MAX_STEPS;
      controlsReady();
    }

    projectSelect.onchange = () => {
      currentId = projectSelect.value || null;
      const current = savedProjects().find(project => project.id === currentId);
      revision = current?.revision ?? null;
      plan = normalize(current?.plan) || create();
      status.textContent = '';
      draw();
    };

    const add = button(t('أضف خطوة', 'Add step'), () => {
      plan.steps.push({ id: crypto.randomUUID(), title: '', category: 'Chat', tool: '', done: false, status: 'todo' });
      draw();
      steps.lastElementChild.querySelector('input').focus();
    });
    const template = button(t('قالب فيديو تعليمي', 'Educational video template'), () => {
      currentId = null;
      revision = null;
      plan = {
        title: t('فيديو تعليمي', 'Educational video'),
        steps: [
          [t('ابحث عن المصادر', 'Research sources'), 'Research'],
          [t('اكتب النص', 'Write the script'), 'Writing'],
          [t('صمّم الصور', 'Create visuals'), 'Images'],
          [t('جهّز التعليق الصوتي', 'Prepare narration'), 'Audio'],
          [t('حرّر الفيديو وراجعه', 'Edit and review the video'), 'Video']
        ].map(([name, category], i) => ({ id: 'template-step-' + (i + 1), title: name, category, tool: '', done: false, status: 'todo' }))
      };
      updateProjects();
      draw();
    });
    function ready() {
      if (plan.title.trim() && plan.steps.length && plan.steps.every(step => step.title.trim())) return true;
      status.textContent = t('أضف اسمًا للمشروع ولكل خطوة.', 'Name the workflow and every step.');
      return false;
    }
    function controlsReady() {
      save.disabled = !hydrated || busy;
      projectSelect.disabled = !hydrated || busy;
      remove.disabled = !hydrated || busy || !currentId;
    }
    function storageError(error) {
      if (error.code === 'limit') return t('بلغت الحد الأقصى للمشاريع المحفوظة.', 'You reached the saved workflow limit.');
      if (error.code === 'conflict') return t('تغيّر المشروع في تبويب آخر. صدّر مسودتك قبل إعادة فتح المشروع.',
        'This workflow changed in another tab. Export your draft before reopening the workflow.');
      return t('تعذّر الوصول إلى مساحة العمل المحلية. يمكنك تصدير المسودة.', 'Local workspace is unavailable. You can export this draft.');
    }
    const save = button(t('حفظ على هذا الجهاز', 'Save on this device'), async () => {
      if (!hydrated || busy || !ready()) return;
      const id = currentId || crypto.randomUUID();
      const draft = plan;
      const record = normalize(draft);
      const expected = revision;
      busy = true;
      controlsReady();
      try {
        const projects = updateSnapshot(await (await storage()).save(id, record, expected));
        if (plan === draft) {
          currentId = id;
          revision = projects.find(project => project.id === id).revision;
        }
        updateProjects();
        status.textContent = t('تم الحفظ.', 'Workflow saved.');
      } catch (error) {
        status.textContent = storageError(error);
        if (error.code === 'conflict') loadProjects().then(updateProjects).catch(() => {});
      } finally {
        busy = false;
        controlsReady();
      }
    });
    const remove = button(t('حذف المشروع المحفوظ', 'Delete saved workflow'), async () => {
      if (busy || !currentId || !confirm(t('حذف المشروع المحفوظ؟', 'Delete the saved workflow?'))) return;
      const draft = plan;
      const id = currentId;
      const expected = revision;
      busy = true;
      controlsReady();
      try {
        updateSnapshot(await (await storage()).remove(id, expected));
        if (plan === draft) { currentId = revision = null; plan = create(); }
        updateProjects();
        draw();
        status.textContent = t('تم الحذف.', 'Workflow deleted.');
      } catch (error) {
        status.textContent = storageError(error);
        if (error.code === 'conflict') loadProjects().then(updateProjects).catch(() => {});
      } finally {
        busy = false;
        controlsReady();
      }
    });
    const share = button(t('أنشئ رابط مشاركة', 'Create share link'), () => {
      if (!ready()) return;
      const address = new URL(location.pathname, location.origin);
      address.hash = new URLSearchParams({ workflow: JSON.stringify(workflowLogic.publicPlan(plan)) });
      if (address.hash.length > 12000) {
        status.textContent = t('الخطة طويلة للرابط. استخدم التصدير.', 'The workflow is too long for a link. Use export.');
        return;
      }
      shareField.value = address.href;
      shareField.hidden = false;
      shareField.focus();
      shareField.select();
      status.textContent = t('يتضمن الرابط أسماء الخطوات ومواعيدها وحالاتها. تبقى الملاحظات والمدخلات والمخرجات الخاصة على جهازك.', 'The link includes step names, dates and states. Private notes, inputs and outputs stay on this device.');
    });
    function exportPlan(markdown) {
      if (!ready()) return;
      const text = markdown
        ? ['# ' + plan.title, '', scheduleReport(), '', ...plan.steps.map(step => '- [' + (step.done ? 'x' : ' ') +
          '] ' + step.title + (step.tool ? ' (' + step.tool + ')' : '') + (step.due ? ' · ' + step.due : '')), '', plan.notes || ''].join('\n')
        : JSON.stringify(plan, null, 2);
      const address = URL.createObjectURL(new Blob([text], { type: markdown ? 'text/markdown' : 'application/json' }));
      const file = el('a');
      file.href = address;
      file.download = markdown ? 'atlas-workflow.md' : 'atlas-workflow.json';
      file.click();
      setTimeout(() => URL.revokeObjectURL(address), 1000);
    }
    const studio = button(t('نسخ إلى الاستوديو', 'Copy to Studio'), () => {
      if (!plan.title.trim() || !plan.steps.length || plan.steps.some(step => !step.title.trim())) {
        status.textContent = t('أضف عنوانًا للمشروع ولكل خطوة.', 'Add a project title and name each step.');
        return;
      }
      const key = 'atlas-workflow-inbox-v1';
      try {
        if (localStorage.getItem(key) && !confirm(t('استبدال نسخة المسار غير المحفوظة في الاستوديو؟',
          'Replace the unsaved workflow copy in Studio?'))) return;
        const steps = plan.steps.map(({title, tool, done}) => ({title, tool, done}));
        localStorage.setItem(key, JSON.stringify({title: plan.title, category: plan.steps[0].category, steps}));
      } catch {
        status.textContent = t('تعذّر نسخ المسار محليًا.', 'Could not copy the workflow locally.');
        return;
      }
      const link = document.createElement('a');
      link.href = './studio-v3.html#workflow';
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = t('فتح النسخة في الاستوديو', 'Open copy in Studio');
      status.replaceChildren(t('نُسخت العناوين والأدوات وحالة الإنجاز فقط. ', 'Copied titles, tools and completion only. '), link);
      link.click();
    });
    const download = button(t('تصدير JSON', 'Export JSON'), () => exportPlan(false));
    const markdown = button(t('تصدير Markdown', 'Export Markdown'), () => exportPlan(true));
    const importFile = el('input');
    importFile.type = 'file';
    importFile.accept = '.json,application/json';
    importFile.setAttribute('aria-label', t('استيراد مسار JSON', 'Import workflow JSON'));
    importFile.onchange = async () => {
      const file = importFile.files[0];
      importFile.value = '';
      if (!file) return;
      try {
        if (file.size > 65536) throw new Error('size');
        const imported = normalize(JSON.parse(await file.text()));
        if (!imported?.title.trim() || !imported.steps.length || imported.steps.some(step => !step.title.trim())) {
          throw new Error('format');
        }
        if (!root.isConnected) return;
        currentId = null;
        revision = null;
        plan = imported;
        updateProjects();
        draw();
        status.textContent = t('راجع المسار المستورد ثم احفظه.', 'Review the imported workflow before saving it.');
      } catch {
        status.textContent = t('تعذّر استيراد الملف. اختر تصدير JSON صالحًا من أطلس.', 'Import failed. Choose a valid Atlas JSON export.');
      }
    };

    const retry = button(t('أعد تحميل المشاريع', 'Retry loading workflows'), () => hydrate());
    retry.hidden = true;
    function hydrate() {
      retry.hidden = true;
      status.textContent = t('جارٍ تحميل مساحة العمل المحلية…', 'Loading local workspace…');
      loadProjects().then(() => {
        hydrated = true;
        status.textContent = '';
        updateProjects();
      }).catch(error => {
        status.textContent = storageError(error);
        retry.hidden = false;
      }).finally(controlsReady);
    }
    root.append(projectSearch, projectSelect, template, title, group, notes, progress, toggleBoard, toggleTimeline, showMap, report, timeline, map, board, steps, add, save, studio, remove, share, shareField, download, markdown, importFile, retry, status);
    updateProjects();
    draw();
    show(el('h2', t('محرر سير العمل', 'Workflow builder')),
      el('p', t('رتّب الخطوات وافتح الأدوات لتنفيذها بنفسك.', 'Arrange the steps and open tools to complete them yourself.')), root);
    hydrate();
  }

  return { open, fromLink, savedProjects };
})();

if (typeof module !== 'undefined') module.exports = workflowLogic;
