'use strict';

const atlasLab = (() => {
  const tracks = [
    ['study', ['الدراسة والمراجعة', 'Study and revision'], [
      ['قسّم فقرة من كتابك إلى ثلاثة مفاهيم رئيسية.', 'Split a textbook paragraph into three key concepts.'],
      ['اطلب سؤالًا لكل مفهوم وأجب قبل عرض الحل.', 'Generate one question per concept and answer before revealing the solution.'],
      ['قارن الإجابات بالكتاب وأعد السؤال الذي أخطأت فيه.', 'Check against the textbook and retry a missed question.']
    ]],
    ['research', ['بحث بمراجع قابلة للتحقق', 'Research with verifiable sources'], [
      ['صغ سؤالًا محددًا وحدد نوع المصدر المطلوب.', 'Write a narrow question and choose a suitable source type.'],
      ['ابحث عن مصدرين أصليين وسجّل الرابط والتاريخ.', 'Find two primary sources and record their URLs and dates.'],
      ['راجع ما إذا كان كل استنتاج مدعومًا بالدليل المرتبط به.', 'Check that every conclusion has supporting evidence.']
    ]],
    ['slides', ['عرض من فكرة واحدة', 'A presentation from one idea'], [
      ['حدّد الجمهور ورسالة العرض في جملة.', 'Define the audience and one-sentence message.'],
      ['ضع رسالة واحدة لكل شريحة وراجع دقة الأرقام.', 'Use one point per slide and verify numerical claims.'],
      ['اختبر قراءة النص على الهاتف وصدّر نسخة للمراجعة.', 'Check readability on a phone and export a review copy.']
    ]]
  ];

  function lessons() {
    const area = el('div');
    area.className = 'profile-grid';
    for (const [key, label, steps] of tracks) {
      const card = el('section');
      card.className = 'profile-section atlas-learning';
      const storage = 'atlas-academy:' + key;
      const done = new Set(personalList(storage));
      const progress = el('output');
      progress.setAttribute('aria-live', 'polite');
      const draw = () => { progress.textContent = t('الإنجاز', 'Progress') + ' · ' + done.size + '/' + steps.length; };
      card.append(el('h3', t(...label)), progress);
      for (const [i, step] of steps.entries()) {
        const label = el('label');
        const check = el('input');
        check.type = 'checkbox';
        check.checked = done.has(i);
        check.onchange = () => {
          if (check.checked) done.add(i);
          else done.delete(i);
          preferences.set(storage, JSON.stringify([...done]));
          draw();
        };
        label.append(check, document.createTextNode(' ' + t(...step)));
        card.append(label);
      }
      draw();
      area.append(card);
    }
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
