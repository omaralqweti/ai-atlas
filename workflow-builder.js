'use strict';

const flowBuilder = (() => {
  const key = 'atlas-workflow-projects-v1';
  const MAX_STEPS = 12;
  const MAX_PROJECTS = 30;
  const create = () => ({ title: '', steps: [] });
  const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    const parsed = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value ? value : '';
  }

  function normalize(value) {
    if (!value || typeof value.title !== 'string' || !Array.isArray(value.steps)) return null;
    const steps = value.steps.slice(0, MAX_STEPS).filter(step =>
      step && typeof step.title === 'string' && typeof step.category === 'string'
    ).map(step => ({
      title: step.title.slice(0, 120),
      category: Object.hasOwn(enSteps, step.category) ? step.category : 'Chat',
      tool: typeof step.tool === 'string' && validId.test(step.tool) ? step.tool.slice(0, 80) : '',
      done: step.done === true,
      due: validDate(step.due)
    }));
    return { title: value.title.slice(0, 120), steps,
      group: typeof value.group === 'string' ? value.group.slice(0, 60) : '',
      notes: typeof value.notes === 'string' ? value.notes.slice(0, 4000) : '' };
  }

  function savedProjects() {
    return personalList(key).filter(row => row && typeof row.id === 'string' && normalize(row.plan))
      .slice(0, MAX_PROJECTS);
  }

  function fromLink() {
    const encoded = new URLSearchParams(location.hash.slice(1)).get('workflow');
    if (!encoded || encoded.length > 12000) return null;
    try { return normalize(JSON.parse(encoded)); } catch { return null; }
  }

  function open(shared) {
    let currentId = null;
    let plan = normalize(shared) || create();
    const root = el('div');
    root.className = 'flow-builder';
    const projectSelect = el('select');
    projectSelect.setAttribute('aria-label', t('المشاريع المحفوظة', 'Saved workflows'));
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
    board.className = 'v6-fields';
    board.hidden = true;
    function drawBoard() {
      if (board.hidden) return;
      board.replaceChildren();
      for (const done of [false, true]) {
        const lane = el('section');
        lane.append(el('h3', done ? t('مكتملة', 'Done') : t('قيد التنفيذ', 'To do')));
        for (const step of plan.steps.filter(item => item.done === done)) {
          lane.append(button(step.title || t('خطوة بلا عنوان', 'Untitled step'), () => {
            step.done = !done;
            draw();
            toggleBoard.focus();
          }));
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
    const toggleTimeline = button(t('الجدول الزمني', 'Timeline'), () => {
      timeline.hidden = !timeline.hidden;
      toggleTimeline.setAttribute('aria-expanded', String(!timeline.hidden));
      drawTimeline();
    });
    toggleTimeline.setAttribute('aria-expanded', 'false');
    function drawTimeline() {
      if (timeline.hidden) return;
      const scheduled = plan.steps.filter(step => step.due).sort((a,b) => a.due.localeCompare(b.due));
      timeline.replaceChildren();
      for (const step of scheduled) {
        const row = el('li');
        const date = el('time', step.due);
        date.dateTime = step.due;
        row.append(date, document.createTextNode(' · ' + step.title + (step.done ? ' ✓' : '')));
        timeline.append(row);
      }
      if (!scheduled.length) timeline.append(el('li', t('حدّد تاريخًا لمهمة لعرضها هنا.', 'Set a task due date to see it here.')));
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
      for (const { id, plan: saved } of savedProjects()) {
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
        const name = el('input');
        name.maxLength = 120;
        name.value = step.title;
        name.setAttribute('aria-label', t('اسم الخطوة ', 'Step name ') + (index + 1));
        name.oninput = () => { step.title = name.value; drawTimeline(); };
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
        completed.onchange = () => { step.done = completed.checked; updateProgress(); drawTimeline(); };
        const done = el('label');
        done.append(completed, document.createTextNode(t(' اكتملت الخطوة', ' Step complete')));
        function move(offset) {
          const target = index + offset;
          [plan.steps[index], plan.steps[target]] = [plan.steps[target], plan.steps[index]];
          draw();
          steps.children[target].querySelector('input').focus();
        }
        const up = button(t('لأعلى', 'Move up'), () => move(-1));
        const down = button(t('لأسفل', 'Move down'), () => move(1));
        up.disabled = index === 0;
        down.disabled = index === plan.steps.length - 1;
        const due = el('input');
        due.type = 'date';
        due.value = step.due || '';
        due.setAttribute('aria-label', t('موعد الخطوة ', 'Step due date ') + (index + 1));
        due.onchange = () => { step.due = validDate(due.value); drawTimeline(); };
        row.append(name, category, toolPicker, due, done);
        row.addEventListener('dragover', event => {
          if (event.dataTransfer.types.includes('application/x-atlas-step')) event.preventDefault();
        });
        row.addEventListener('drop', event => {
          if (!event.dataTransfer.types.includes('application/x-atlas-step')) return;
          event.preventDefault();
          const source = Number(event.dataTransfer.getData('application/x-atlas-step'));
          if (!Number.isInteger(source) || source < 0 || source >= plan.steps.length || source === index) return;
          const [moved] = plan.steps.splice(source, 1);
          plan.steps.splice(index, 0, moved);
          draw();
          steps.children[index].querySelector('input').focus();
        });
        const handle = el('span', '↕');
        handle.draggable = true;
        handle.title = t('اسحب لترتيب الخطوة', 'Drag to reorder the step');
        handle.setAttribute('aria-hidden', 'true');
        handle.addEventListener('dragstart', event => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('application/x-atlas-step', String(index));
        });
        row.prepend(handle);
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
          draw();
          (steps.children[index]?.querySelector('input') || add).focus();
        }));
        steps.append(row);
      });
      drawBoard();
      drawTimeline();
      add.disabled = plan.steps.length >= MAX_STEPS;
      remove.disabled = !currentId;
    }

    projectSelect.onchange = () => {
      currentId = projectSelect.value || null;
      plan = normalize(savedProjects().find(project => project.id === currentId)?.plan) || create();
      status.textContent = '';
      draw();
    };

    const add = button(t('أضف خطوة', 'Add step'), () => {
      plan.steps.push({ title: '', category: 'Chat', tool: '', done: false });
      draw();
      steps.lastElementChild.querySelector('input').focus();
    });
    const template = button(t('قالب فيديو تعليمي', 'Educational video template'), () => {
      currentId = null;
      plan = {
        title: t('فيديو تعليمي', 'Educational video'),
        steps: [
          [t('ابحث عن المصادر', 'Research sources'), 'Research'],
          [t('اكتب النص', 'Write the script'), 'Writing'],
          [t('صمّم الصور', 'Create visuals'), 'Images'],
          [t('جهّز التعليق الصوتي', 'Prepare narration'), 'Audio'],
          [t('حرّر الفيديو وراجعه', 'Edit and review the video'), 'Video']
        ].map(([name, category]) => ({ title: name, category, tool: '', done: false }))
      };
      updateProjects();
      draw();
    });
    function ready() {
      if (plan.title.trim() && plan.steps.length && plan.steps.every(step => step.title.trim())) return true;
      status.textContent = t('أضف اسمًا للمشروع ولكل خطوة.', 'Name the workflow and every step.');
      return false;
    }
    const save = button(t('حفظ على هذا الجهاز', 'Save on this device'), () => {
      if (!ready()) return;
      const projects = savedProjects();
      const id = currentId || crypto.randomUUID();
      const existing = projects.findIndex(project => project.id === id);
      if (existing < 0 && projects.length >= MAX_PROJECTS) {
        status.textContent = t('بلغت الحد الأقصى للمشاريع المحفوظة.', 'You reached the saved workflow limit.');
        return;
      }
      if (existing >= 0) projects[existing] = { id, plan };
      else projects.unshift({ id, plan });
      try {
        localStorage.setItem(key, JSON.stringify(projects));
        currentId = id;
        updateProjects();
        remove.disabled = false;
        status.textContent = t('تم الحفظ.', 'Workflow saved.');
      } catch {
        status.textContent = t('تعذر الحفظ المحلي.', 'Local storage is unavailable.');
      }
    });
    const remove = button(t('حذف المشروع المحفوظ', 'Delete saved workflow'), () => {
      if (!currentId || !confirm(t('حذف المشروع المحفوظ؟', 'Delete the saved workflow?'))) return;
      try {
        localStorage.setItem(key, JSON.stringify(savedProjects().filter(project => project.id !== currentId)));
        currentId = null;
        plan = create();
        updateProjects();
        draw();
        status.textContent = t('تم الحذف.', 'Workflow deleted.');
      } catch {
        status.textContent = t('تعذر الحذف المحلي.', 'Could not remove the local workflow.');
      }
    });
    const share = button(t('أنشئ رابط مشاركة', 'Create share link'), () => {
      if (!ready()) return;
      const address = new URL(location.pathname, location.origin);
      address.hash = new URLSearchParams({ workflow: JSON.stringify({ title: plan.title, steps: plan.steps }) });
      if (address.hash.length > 12000) {
        status.textContent = t('الخطة طويلة للرابط. استخدم التصدير.', 'The workflow is too long for a link. Use export.');
        return;
      }
      shareField.value = address.href;
      shareField.hidden = false;
      shareField.focus();
      shareField.select();
      status.textContent = t('يمكن لمن يملك الرابط قراءة أسماء الخطوات.', 'Anyone with the link can read the step names.');
    });
    function exportPlan(markdown) {
      if (!ready()) return;
      const text = markdown
        ? ['# ' + plan.title, '', ...plan.steps.map(step => '- [' + (step.done ? 'x' : ' ') +
          '] ' + step.title + (step.tool ? ' (' + step.tool + ')' : '') + (step.due ? ' · ' + step.due : '')), '', plan.notes || ''].join('\n')
        : JSON.stringify(plan, null, 2);
      const address = URL.createObjectURL(new Blob([text], { type: markdown ? 'text/markdown' : 'application/json' }));
      const file = el('a');
      file.href = address;
      file.download = markdown ? 'atlas-workflow.md' : 'atlas-workflow.json';
      file.click();
      setTimeout(() => URL.revokeObjectURL(address), 1000);
    }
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
        plan = imported;
        updateProjects();
        draw();
        status.textContent = t('راجع المسار المستورد ثم احفظه.', 'Review the imported workflow before saving it.');
      } catch {
        status.textContent = t('تعذّر استيراد الملف. اختر تصدير JSON صالحًا من أطلس.', 'Import failed. Choose a valid Atlas JSON export.');
      }
    };

    root.append(projectSelect, template, title, group, notes, progress, toggleBoard, toggleTimeline, timeline, board, steps, add, save, remove, share, shareField, download, markdown, importFile, status);
    updateProjects();
    draw();
    show(el('h2', t('محرر سير العمل', 'Workflow builder')),
      el('p', t('رتّب الخطوات وافتح الأدوات لتنفيذها بنفسك.', 'Arrange the steps and open tools to complete them yourself.')), root);
  }

  return { open, fromLink, savedProjects };
})();
