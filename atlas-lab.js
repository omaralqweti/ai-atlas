'use strict';

const atlasLab = (() => {
  function lessons(courses) {
    const area = el('div');
    area.className = 'academy-view';
    const pick = el('select');
    pick.setAttribute('aria-label', t('مسار التعلم', 'Learning track'));
    for (const course of courses) pick.add(new Option(t(...course.title), course.id));
    const body = el('div');
    function drawCourse() {
      const course = courses.find(item => item.id === pick.value);
      if (!course) return;
      const {id, tasks, quiz} = course;
      const storage = 'atlas-academy:' + id;
      const quizKey = storage + ':quiz';
      const completed = new Set(personalList(storage).filter(i => Number.isInteger(i) && i >= 0 && i < tasks.length));
      let passed = preferences.get(quizKey) === 'passed';
      const progress = el('output');
      progress.setAttribute('aria-live', 'polite');
      const meter = el('progress');
      meter.max = tasks.length + 1;
      meter.setAttribute('aria-label', t('تقدم المسار', 'Track progress'));
      const update = () => {
        meter.value = completed.size + Number(passed);
        progress.textContent = t('الإنجاز', 'Progress') + ' · ' + meter.value + '/' + meter.max;
      };
      const checklist = el('ol');
      tasks.forEach((step, i) => {
        const item = el('li');
        const label = el('label');
        const check = el('input');
        check.type = 'checkbox';
        check.checked = completed.has(i);
        check.onchange = () => {
          if (check.checked) completed.add(i);
          else completed.delete(i);
          preferences.set(storage, JSON.stringify([...completed]));
          update();
        };
        label.append(check, document.createTextNode(' ' + t(...step)));
        item.append(label);
        checklist.append(item);
      });
      const [question, first, second, correct, explanation] = quiz;
      const options = el('fieldset');
      options.append(el('legend', t(...question)));
      [first, second].forEach((choice, i) => {
        const label = el('label');
        const input = el('input');
        input.type = 'radio';
        input.name = 'academy-answer';
        input.value = String(i);
        label.append(input, document.createTextNode(' ' + t(...choice)));
        options.append(label);
      });
      const status = el('p');
      status.setAttribute('role', 'status');
      if (passed) status.textContent = t('تم اجتياز الاختبار القصير.', 'Quiz passed.');
      const score = button(t('تحقق من الإجابة', 'Check answer'), () => {
        const answer = options.querySelector('input:checked');
        if (!answer) {
          options.querySelector('input').focus();
          status.textContent = t('اختر إجابة أولًا.', 'Choose an answer first.');
          return;
        }
        if (Number(answer.value) === correct) {
          passed = true;
          preferences.set(quizKey, 'passed');
        }
        status.textContent = (Number(answer.value) === correct ? t('صحيح. ', 'Correct. ') :
          t('جرّب مرة أخرى. ', 'Try again. ')) + t(...explanation);
        update();
      });
      const related = el('div');
      related.className = 'bar';
      for (const tool of course.tools.map(id => tools.find(item => item.id === id)).filter(Boolean)) {
        related.append(button(tool.name, () => details(tool)));
      }
      const plan = button(t('افتح خطوات الدرس في محرر المسارات', 'Open lesson steps in Workflow Builder'), () =>
        flowBuilder.open({ title: t(...course.title), steps: tasks.map(([arabic, english], index) => ({
          id: 'lesson-' + (index + 1), title: t(arabic, english), category: 'Learning',
          done: completed.has(index)
        })) }));
      update();
      body.replaceChildren(el('h3', t(...course.title)), meter, progress, checklist, options, score, status);
      if (related.children.length) body.append(el('h4', t('أدوات للتجربة', 'Tools to try')), related);
      body.append(plan);
    }
    pick.onchange = drawCourse;
    area.append(pick, body);
    drawCourse();
    return area;
  }

  function match() {
    const form = el('form');
    form.className = 'atlas-lab-form';
    const choice = el('select');
    const tasks = [
      ['تلخيص مستند', 'Summarize a document', 'Chat'],
      ['كتابة كود', 'Write code', 'Code'],
      ['إنشاء صور', 'Create images', 'Images'],
      ['إنتاج فيديو', 'Create a video', 'Video'],
      ['البحث عن مصادر', 'Find research sources', 'Research'],
      ['تصميم عرض', 'Design a presentation', 'Design']
    ];
    tasks.forEach((task, i) => choice.add(new Option(t(...task), String(i))));
    const experience = el('select');
    experience.add(new Option(t('مبتدئ', 'Beginner'), 'beginner'));
    experience.add(new Option(t('لدي خبرة', 'Experienced'), 'experienced'));
    const budget = el('input');
    budget.type = 'number';
    budget.min = '0';
    budget.max = '100000';
    budget.step = '0.01';
    budget.value = '0';
    const submit = el('button', t('اعرض المطابقات', 'Show matches'));
    submit.type = 'submit';
    const field = (name, input) => {
      const label = el('label', name);
      input.setAttribute('aria-label', name);
      label.append(input);
      return label;
    };
    form.append(field(t('المهمة', 'Task'), choice), field(t('الخبرة', 'Experience'), experience),
      field(t('ميزانية شهرية لكل أداة بالدولار', 'Monthly USD budget per tool'), budget), submit);
    form.onsubmit = event => {
      event.preventDefault();
      const task = tasks[Number(choice.value)];
      const cap = budget.value;
      const level = experience.value;
      $('recommend').click();
      const advisor = $('content').querySelector('form');
      advisor.querySelector('[type=search]').value = t(...task);
      advisor.querySelector('select').value = task[2];
      advisor.querySelector('[type=number]').value = cap;
      advisor.querySelectorAll('select')[1].value = level;
      advisor.requestSubmit();
    };
    show(el('h2', 'Atlas Match'), form);
  }

  const radarItems = [
    ['2026-11-30', 'GitHub Copilot', 'تحديث Copilot لإصدارات JetBrains', 'JetBrains Copilot update',
      'https://github.blog/changelog/month/11-2026/'],
    ['2026-11-17', 'GitHub Copilot', 'إتاحة GPT-6.2 Astra وSol في Copilot', 'GPT-6.2 Astra and Sol come to Copilot',
      'https://github.blog/changelog/2026-11-18-openais-gpt-6-2-astra-and-gpt-6-2-sol-now-available/'],
    ['2026-09-25', 'ChatGPT', 'سجل الأمان في ChatGPT', 'Security history in ChatGPT',
      'https://help.openai.com/en/articles/6825453-chatgpt-release-notes']
  ];

  function radar() {
    const feed = el('div');
    feed.className = 'profile-grid';
    for (const [date, tool, arTitle, enTitle, url] of radarItems) {
      const entry = el('article');
      entry.className = 'profile-section';
      const time = el('time', date);
      time.dateTime = date;
      const link = el('a', t('سجل الإصدار الرسمي', 'Official release notes'));
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      entry.append(time, el('h3', tool), el('p', t(arTitle, enTitle)), link);
      feed.append(entry);
    }
    show(el('h2', 'Atlas Radar'), el('p', t('تحديثات منتقاة يدويًا من سجلات إصدار الناشرين.',
      'A curated selection from publishers’ release notes.')), button(t('أحدث إضافات الدليل', 'Latest directory additions'), atlasDiscovery.latest), feed);
  }

  function suggest() {
    const form = el('form');
    form.className = 'atlas-lab-form';
    const name = el('input');
    name.required = true;
    name.maxLength = 80;
    const website = el('input');
    website.required = true;
    website.type = 'url';
    website.maxLength = 240;
    const reason = el('textarea');
    reason.required = true;
    reason.maxLength = 500;
    const status = el('p');
    status.setAttribute('role', 'status');
    const submit = el('button', t('جهّز الاقتراح في GitHub', 'Prepare suggestion on GitHub'));
    submit.type = 'submit';
    for (const [text, field] of [[t('اسم الأداة', 'Tool name'), name], [t('الموقع الرسمي', 'Official site'), website],
      [t('ما المهمة التي تحلها؟', 'What task does it solve?'), reason]]) {
      const label = el('label', text);
      label.append(field);
      form.append(label);
    }
    form.append(submit, status);
    form.onsubmit = event => {
      event.preventDefault();
      const official = visualHttps(website.value.trim());
      if (!official || !name.value.trim() || !reason.value.trim()) {
        status.textContent = t('أدخل رابط HTTPS واملأ الحقول.', 'Provide an HTTPS URL and complete all fields.');
        return;
      }
      const issue = new URL('https://github.com/omaralqweti/ai-atlas/issues/new');
      issue.search = new URLSearchParams({
        title: 'Tool suggestion: ' + name.value.trim().replace(/\s+/g, ' '),
        body: ['Official website: ' + official, '', 'Task or use case:', reason.value.trim(), '', 'Status: pending maintainer review'].join('\n')
      });
      const open = el('a', t('افتح المسودة في GitHub', 'Open draft on GitHub'));
      open.href = issue.href;
      status.replaceChildren(open);
      open.focus();
    };
    show(el('h2', t('اقتراح أداة', 'Suggest a tool')), el('p', t(
      'الاقتراح يُجهّز كمسودة لبلاغ عام في GitHub. يتحقق المراجع منه قبل إضافته للدليل. تجنّب البيانات الشخصية.',
      'Prepare a public GitHub issue draft. A maintainer reviews the suggestion before catalog inclusion. Avoid personal information.')), form);
  }

  function shortcuts() {
    const panel = el('div');
    panel.className = 'atlas-lab-shortcuts';
    const buttons = el('div');
    buttons.className = 'atlas-picks';
    buttons.append(button('Atlas Match', match), button('Atlas Radar', radar),
      button(t('اقترح أداة', 'Suggest a tool'), suggest));
    const studio = el('a', t('حاسبة الاشتراكات', 'Subscription calculator'));
    studio.href = './studio-v3.html#costs';
    studio.className = 'atlas-hero-studio';
    buttons.append(studio);
    panel.append(el('h2', t('خطّط مشروعك', 'Plan your project')), buttons);
    return panel;
  }

  return { lessons, shortcuts };
})();
