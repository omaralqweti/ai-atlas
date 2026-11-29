'use strict';

(() => {
  // The fixtures are original classroom exercises. Versioned IDs keep votes tied to the same input and algorithms.
  const fixtures = {
    ar: {
      id: 'summaries-ar-1',
      title: 'موعد مكتبة النادي',
      text: 'في بداية اجتماع النادي اختار الأعضاء مكان لوحة الإعلانات. ثم جربوا لونين للخريطة وأعادوا المقاعد إلى أماكنها. قرر نادي القراءة فتح المكتبة يوم الخميس حتى الساعة السادسة. سيجرب النادي موعد المكتبة الجديد لمدة أربعة أسابيع. يسجل أمين المكتبة عدد الزوار كل خميس قبل إغلاق المكتبة. بعد أربعة أسابيع يقارن النادي عدد الزوار ليقرر استمرار الموعد.',
      markers: ['السادسة', 'أربعة أسابيع', 'عدد الزوار']
    },
    en: {
      id: 'summaries-en-1',
      title: 'The library club’s opening hours',
      text: 'At the club meeting, the members chose a wall for their noticeboard. They tried two map colours before moving the chairs back. The reading club will keep the library open until six on Thursdays. The club will trial the new library hours for four weeks. The librarian will count visitors before closing the library each Thursday. After four weeks the club will review the number of visitors and decide whether to keep the hours.',
      markers: ['six', 'four weeks', 'visitors']
    }
  };

  const stopWords = new Set(('a an and are as at be by for from has have in into is it of on or that the their they to was were will with ' +
    'إلى أو التي الذي ثم حتى على عن في قد كان كانت كما كل لذا ما من هو هي و هذا هذه').normalize('NFKC')
    .replace(/[أإآ]/g, 'ا').split(/\s+/u));

  function tokens(text) {
    return text.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/gu, '')
      .replace(/[أإآ]/gu, 'ا').match(/[\p{L}\p{N}]+/gu) || [];
  }

  function terms(text) {
    return tokens(text).filter(word => word.length > 1 && !stopWords.has(word));
  }

  function frequencies(lists) {
    const counts = new Map();
    for (const list of lists) {
      for (const term of list) counts.set(term, (counts.get(term) || 0) + 1);
    }
    return counts;
  }

  function summaries(input) {
    const sentences = (input.match(/[^.!?؟。！\n]+[.!?؟。！]*/gu) || []).map(s => s.trim()).filter(Boolean);
    const sets = sentences.map(s => new Set(terms(s)));
    const counts = frequencies(sets);
    const ranked = sets.map((words, index) => {
      let total = 0;
      for (const word of words) total += counts.get(word) - 1;
      return { index, score: total / Math.sqrt(Math.max(1, words.size)) };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    const picked = ranked.slice(0, 2).sort((a, b) => a.index - b.index);
    return {
      position: sentences.slice(0, 2).join(' '),
      frequency: picked.map(({ index }) => sentences[index]).join(' ')
    };
  }

  function coveredMarkers(output, markers) {
    const sequence = ' ' + tokens(output).join(' ') + ' ';
    return markers.filter(marker => sequence.includes(' ' + tokens(marker).join(' ') + ' '));
  }

  function modelName(key) {
    return key === 'position'
      ? t('الجملتان الافتتاحيتان', 'Opening sentences')
      : t('تكرار الكلمات بين الجمل', 'Terms shared between sentences');
  }

  function action(text, fn) {
    const result = button(text, fn);
    result.type = 'button';
    return result;
  }

  function picker(caption, choices, initial) {
    const wrapper = el('label', caption);
    wrapper.className = 'auth-field';
    const input = el('select');
    for (const [key, label] of choices) {
      const opt = el('option', label);
      opt.value = key;
      input.append(opt);
    }
    input.value = initial;
    wrapper.append(input);
    return { wrapper, input };
  }

  function section(title) {
    const node = el('section');
    node.className = 'profile-section';
    node.append(el('h3', title));
    return node;
  }

  function bar(...children) {
    const row = el('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-block:.65rem';
    row.append(...children);
    return row;
  }

  function statusLine() {
    const node = el('p');
    node.setAttribute('role', 'status');
    return node;
  }

  function sourceLink(label, href) {
    const node = el('a', label);
    node.href = href;
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
    return node;
  }

  function layout(title) {
    const node = el('div');
    node.className = 'tool-detail';
    const heading = el('h2', title);
    heading.id = 'atlas-experiment-heading';
    node.append(heading);
    show(node);
    $('modal').setAttribute('aria-labelledby', heading.id);
    return node;
  }

  function languagePicker() {
    return picker(t('لغة نص التجربة', 'Experiment text language'), [['ar', 'العربية'], ['en', 'English']], ar ? 'ar' : 'en');
  }

  function textBlock(value, language) {
    const node = el('p', value);
    node.lang = language;
    node.dir = 'auto';
    node.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
    return node;
  }

  function download(filename, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = el('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function researchArchive() {
    const wrapper = el('details');
    wrapper.append(el('summary', t('اختبارات منشورة لنماذج الذكاء الاصطناعي', 'Published AI model benchmarks')));
    wrapper.append(el('p', t('هذه قياسات الباحثين في الدراسات الأصلية. قارن الأرقام داخل الاختبار الواحد. يرتبط كل قياس بإصدار نموذج ومجموعة بيانات محددين.',
      'These measurements come from the original researchers. Compare scores within one test. Each result applies to a specific model version and dataset.')));
    const report = 'https://cdn.openai.com/papers/gpt-4.pdf';
    const references = [
      [t('فهم النصوص', 'Text understanding'), 'HellaSwag · 2023',
        t('توقّع نهاية موقف من خيارات محددة بعد عشرة أمثلة. الأعلى أفضل.', 'Choose a plausible ending after ten examples. Higher accuracy is better.'),
        'GPT-4 · 95.3%', 'GPT-3.5 · 85.5%', report, t('تقرير GPT-4، الجدول 2', 'GPT-4 report, Table 2')],
      [t('البرمجة', 'Coding'), 'HumanEval · 2023',
        t('توليد دوال Python واختبارها، دون أمثلة مسبقة في الطلب. أبلغ المؤلفون عن تداخل محتمل بين بعض الأسئلة وبيانات التدريب.', 'Generate Python functions that pass unit tests, with no examples in the prompt. The authors report possible training-data overlap for some tasks.'),
        'GPT-4 · 67.0%', 'GPT-3.5 · 48.1%', report, t('تقرير GPT-4، الجدولان 2 و11', 'GPT-4 report, Tables 2 and 11')],
      [t('الترجمة', 'Translation'), 'WMT 2014 · 2017',
        t('ترجمة الإنجليزية إلى الألمانية. يقيس BLEU التطابق مع الترجمات المرجعية. الأعلى أفضل في هذا الاختبار.', 'English to German. BLEU measures overlap with reference translations. Higher is better on this test.'),
        'Transformer (big) · 28.4 BLEU', 'Transformer (base) · 27.3 BLEU',
        'https://papers.neurips.cc/paper/7181-attention-isall-you-need.pdf', t('ورقة Transformer، الجدول 2', 'Transformer paper, Table 2')],
      [t('توليد الصور', 'Image generation'), 'CIFAR-10 · 2020',
        t('توليد صور دون شرط نصي. يقارن FID توزيع سمات الصور المتولدة بصور مرجعية. الأقل أفضل.', 'Unconditional image generation. FID compares feature distributions of generated and reference images. Lower is better.'),
        'DDPM (Lsimple) · 3.17 FID', 'DDPM (L, fixed isotropic Σ) · 13.51 FID',
        'https://papers.nips.cc/paper_files/paper/2020/file/4c5bcfec8584af0d967f1ab10179ca4b-Paper.pdf', t('ورقة DDPM، الجدول 1', 'DDPM paper, Table 1')]
    ];
    const grid = el('div');
    grid.className = 'profile-grid';
    for (const [name, task, note, first, second, url, citation] of references) {
      const card = section(name);
      const list = el('ol');
      for (const score of [first, second]) {
        const item = el('li', score);
        item.dir = 'ltr';
        list.append(item);
      }
      card.append(el('strong', task), el('p', note), list, sourceLink(citation, url));
      grid.append(card);
    }
    wrapper.append(grid);
    return wrapper;
  }

  function voting(fixture) {
    const area = section(t('أي الطريقتين حفظت تفاصيل القرار؟', 'Which method preserved the decision better?'));
    const controls = el('div');
    const totals = statusLine();
    const feedback = statusLine();
    const choices = ['frequency', 'position', 'tie'];
    const name = key => key === 'tie' ? t('تعادل', 'Tie') : modelName(key);
    let busy = false;
    async function refresh() {
      try {
        if (!db) throw Error('unavailable');
        const response = await db.rpc('atlas_votes', { p_duel: fixture.id });
        if (response.error || !response.data) throw Error('unavailable');
        const values = choices.map(key => Number(response.data[key] || 0));
        if (!values.every(n => Number.isSafeInteger(n) && n >= 0)) throw Error('invalid');
        const count = values.reduce((sum, n) => sum + n, 0);
        totals.textContent = count ? choices.map((key, index) => name(key) + ' · ' + values[index]).join('  |  ')
          : t('لم يُسجّل أي تصويت بعد.', 'No votes have been recorded yet.');
      } catch {
        totals.textContent = t('تعذّر جلب الأصوات الآن.', 'Vote totals are unavailable right now.');
      }
    }
    async function vote(key) {
      if (busy || !db || !user) return;
      busy = true;
      for (const control of controls.querySelectorAll('button')) control.disabled = true;
      try {
        const response = await db.rpc('atlas_vote', { p_duel: fixture.id, p_choice: key });
        if (response.error) throw response.error;
        feedback.textContent = t('حُفظ اختيارك. يمكنك تحديثه لاحقًا.', 'Your vote was saved. You can change it later.');
        await refresh();
      } catch (error) {
        feedback.textContent = String(error?.message || '').includes('hourly_limit')
          ? t('بلغت حد التصويت المؤقت. حاول لاحقًا.', 'The vote limit has been reached. Try again later.')
          : t('تعذّر حفظ الصوت. تحقق من الاتصال وتأكيد بريد الحساب.', 'Could not save the vote. Check your connection and account email confirmation.');
      } finally {
        busy = false;
        for (const control of controls.querySelectorAll('button')) control.disabled = false;
      }
    }
    if (db && user) {
      controls.append(bar(...choices.map(key => action(name(key), () => vote(key)))));
    } else if (!user) {
      controls.append(action(t('الدخول للتصويت', 'Sign in to vote'), () => $('account').click()));
    }
    area.append(controls, totals, feedback);
    refresh();
    return area;
  }

  function openArena() {
    const root = layout(t('ساحة أطلس', 'Atlas Arena'));
    const language = languagePicker();
    const output = el('div');
    const intro = el('p', t('اقرأ إعلان نادي القراءة ثم قارن ملخصين. تُنفّذ الطريقتان على جهازك وتختاران جملتين من الإعلان الأصلي.',
      'Read the club notice and compare two summaries. Both methods run on your device and select two sentences from the original notice.'));
    const run = action(t('أعد الاختبار', 'Run test again'), render);
    let currentReport = '';
    const save = action(t('تنزيل نتيجة الاختبار', 'Download test result'), () => download('atlas-arena.txt', currentReport));
    let currentVotes;
    function render() {
      const key = language.input.value;
      const fixture = fixtures[key];
      const now = new Date();
      const responses = summaries(fixture.text);
      const input = section(fixture.title);
      input.append(textBlock(fixture.text, key), el('small', t('نص تدريبي من تأليف أطلس', 'Original Atlas exercise')));
      const criteria = el('p', t('المعيار الآلي يحسب العبارات المرجعية الموجودة حرفيًا في الملخص بعد توحيد الكتابة. العبارات المختارة لهذا الإعلان',
        'The automatic check counts reference phrases found verbatim after normalizing the text. The reference phrases for this notice are') + ' «' + fixture.markers.join('»، «') + '».');
      const columns = el('div');
      columns.className = 'profile-grid';
      const log = [fixture.id + ' · v1 · ' + now.toISOString(), fixture.text, fixture.markers.join(' | ')];
      for (const name of ['position', 'frequency']) {
        const card = section(modelName(name));
        const result = responses[name];
        const covered = coveredMarkers(result, fixture.markers);
        const note = name === 'position' ? t('تختار أول جملتين في النص.', 'Selects the first two sentences.')
          : t('تعطي الأولوية للجمل التي تتشارك كلمات دالة مع جمل أخرى، ثم تحافظ على ترتيبها في النص.', 'Prioritizes sentences that share terms with other sentences, then restores their original order.');
        const score = covered.length + ' / ' + fixture.markers.length;
        card.append(el('small', note), textBlock(result, key), el('strong', score + ' · ' + t('عبارات مطابقة', 'matching phrases')));
        if (covered.length) card.append(textBlock(covered.join(' · '), key));
        columns.append(card);
        log.push(modelName(name) + ' — ' + score, result, covered.join(' | '));
      }
      currentReport = log.join('\n\n');
      const stamp = el('small', t('تاريخ التشغيل على هذا الجهاز', 'Run on this device') + ' · ' + now.toLocaleString(ar ? 'ar-OM' : 'en-GB'));
      output.replaceChildren(input, criteria, columns, stamp);
      if (currentVotes?.dataset.duel !== fixture.id) {
        currentVotes = voting(fixture);
        currentVotes.dataset.duel = fixture.id;
      }
      output.append(currentVotes);
    }
    language.input.onchange = render;
    root.append(intro, language.wrapper, bar(run, save), output, researchArchive());
    render();
  }

  const deviceDocs = 'https://developer.chrome.com/docs/ai/prompt-api';
  const promptExamples = {
    ar: [
      'اكتب سؤالين يساعدان نادي القراءة على فهم سبب اختيار الأعضاء موعدًا جديدًا للمكتبة.',
      'حوّل هذا الإعلان إلى رسالة قصيرة للأعضاء مع الحفاظ على الوقت والمدة.\n\n' + fixtures.ar.text
    ],
    en: [
      'Write two questions a reading club could ask its members before changing library hours.',
      'Rewrite this notice for club members in two sentences. Preserve its time and trial duration.\n\n' + fixtures.en.text
    ]
  };

  function openLab() {
    const root = layout(t('مختبر أطلس', 'Atlas Lab'));
    const mode = picker(t('التجربة', 'Experiment'), [
      ['summary', t('قارن طريقتي تلخيص', 'Compare two summaries')],
      ['words', t('استخرج الكلمات المتكررة', 'Find repeated terms')],
      ['model', t('تحدث مع نموذج على الجهاز', 'Chat with an on-device model')]
    ], 'summary');
    const language = languagePicker();
    const inputLabel = el('label', t('النص أو السؤال', 'Text or question'));
    inputLabel.className = 'auth-field';
    const input = el('textarea');
    input.dir = 'auto';
    input.maxLength = 4000;
    input.rows = 5;
    input.style.cssText = 'width:100%;min-width:0;resize:vertical';
    inputLabel.append(input);
    const status = statusLine();
    const output = el('div');
    const toolsRow = el('div');
    const help = el('div');
    const enabled = typeof window.LanguageModel?.availability === 'function' && typeof window.LanguageModel?.create === 'function';
    let session;
    let controller;
    let sequence = 0;
    let availability = 'unknown';
    let active = false;
    let history = [];
    let lastExport = '';
    let selectedExample = 0;
    let insertedExample = null;
    const run = action(t('تشغيل', 'Run'), execute);
    const cancel = action(t('إيقاف', 'Stop'), () => {
      dispose();
      configure(false);
    });
    const save = action(t('تنزيل النتيجة كنص', 'Download output as text'), () => download('atlas-lab.txt', lastExport));
    const clear = action(t('مسح الجلسة', 'Clear session'), () => {
      dispose();
      history = [];
      lastExport = '';
      input.value = '';
      insertedExample = null;
      output.replaceChildren();
      save.disabled = true;
      configure(false);
    });
    const sample = action(t('إدراج مثال', 'Insert example'), () => {
      const key = language.input.value;
      const examples = promptExamples[key];
      input.value = mode.input.value === 'model' ? examples[selectedExample++ % examples.length] : fixtures[key].text;
      insertedExample = input.value;
      input.focus();
    });

    function dispose() {
      sequence++;
      controller?.abort();
      controller = undefined;
      try { session?.destroy(); } catch { /* The abort signal may already have closed the session. */ }
      session = undefined;
      active = false;
    }

    function options() {
      const lang = language.input.value;
      return {
        expectedInputs: [{ type: 'text', languages: [lang] }],
        expectedOutputs: [{ type: 'text', languages: [lang] }]
      };
    }

    function resetDisplay() {
      dispose();
      history = [];
      lastExport = '';
      output.replaceChildren();
      save.disabled = true;
      if (input.value === insertedExample) input.value = '';
      insertedExample = null;
      configure(true);
    }

    async function configure(announce) {
      const token = ++sequence;
      const isChat = mode.input.value === 'model';
      cancel.hidden = true;
      run.disabled = false;
      help.replaceChildren();
      if (!isChat) {
        status.textContent = announce ? t('جاهز للتشغيل على جهازك.', 'Ready to run on this device.') : '';
        input.placeholder = t('ألصق فقرة أو اختر إدراج مثال.', 'Paste a passage or insert an example.');
        run.textContent = t('حلّل النص', 'Analyze text');
        return;
      }
      input.placeholder = t('اكتب سؤالًا باللغة المختارة.', 'Write a question in the selected language.');
      run.textContent = t('أرسل إلى نموذج الجهاز', 'Send to device model');
      help.append(sourceLink(t('الأجهزة واللغات المدعومة', 'Device and language requirements'), deviceDocs));
      run.disabled = true;
      availability = 'unavailable';
      if (enabled) {
        status.textContent = t('جارٍ فحص توفر النموذج لهذه اللغة…', 'Checking model availability for this language…');
        try {
          const state = await window.LanguageModel.availability(options());
          if (token !== sequence) return;
          if (['downloadable', 'downloading', 'available'].includes(state)) availability = state;
        } catch { if (token !== sequence) return; }
      }
      run.disabled = availability === 'unavailable';
      if (availability === 'available') {
        status.textContent = t('النموذج جاهز. تبقى المحادثة على جهازك.', 'The model is ready. The conversation stays on this device.');
      } else if (availability === 'downloadable' || availability === 'downloading') {
        run.textContent = t('تنزيل النموذج وتشغيله', 'Download model and run');
        status.textContent = t('يحتاج المتصفح إلى تنزيل النموذج مرة واحدة. اضغط زر التنزيل عند استخدام اتصال مناسب.', 'Your browser needs a one-time model download. Start it when you have a suitable connection.');
      } else {
        status.textContent = t('نموذج الجهاز غير متاح لهذه اللغة أو لهذا المتصفح. يمكنك تجربة الإنجليزية أو اختيار التلخيص المحلي.', 'The model is unavailable for this language or browser. Try English or choose the local summary experiment.');
      }
    }

    function showResults(prompt, responses) {
      const key = language.input.value;
      const turn = section(t('نصك', 'Your text'));
      turn.append(textBlock(prompt, key));
      const result = el('div');
      result.className = 'profile-grid';
      for (const [name, value] of responses) {
        const card = section(name);
        card.append(textBlock(value, key));
        result.append(card);
      }
      const lines = [prompt, ...responses.map(([label, value]) => label + '\n' + value)];
      if (mode.input.value !== 'model') history = [];
      history.push({ turn, result, text: lines.join('\n\n'), prompt, reply: responses[0][1] });
      lastExport = history.map(row => row.text).join('\n\n——\n\n');
      output.replaceChildren(...history.flatMap(row => [row.turn, row.result]));
      save.disabled = false;
    }

    async function execute() {
      if (active) return;
      const value = input.value.trim();
      if (value.length === 0 || value.length > 4000) {
        status.textContent = t('أدخل نصًا بين حرف واحد و٤٠٠٠ حرف.', 'Enter between 1 and 4,000 characters.');
        input.focus();
        return;
      }
      if (!tokens(value).length) {
        status.textContent = t('أضف كلمة واحدة على الأقل إلى النص.', 'Include at least one word in the text.');
        return;
      }
      const chosen = mode.input.value;
      if (chosen === 'summary') {
        const values = summaries(value);
        showResults(value, Object.entries(values).map(([name, content]) => [modelName(name), content]));
        status.textContent = t('اكتمل استخراج الجمل من النص.', 'Sentence extraction complete.');
        return;
      }
      if (chosen === 'words') {
        const counts = [...frequencies([terms(value)])].filter(([, count]) => count > 1);
        counts.sort((a, b) => b[1] - a[1]);
        const words = counts.slice(0, 10).map(([word, count]) => word + ' × ' + count);
        showResults(value, [[t('الكلمات المتكررة', 'Repeated terms'), words.join('\n') || t('لا توجد كلمات دالة متكررة.', 'No repeated terms found.')]]);
        status.textContent = t('اكتمل العدّ بعد استبعاد كلمات الربط الشائعة.', 'Count complete after excluding common function words.');
        return;
      }
      if (!enabled || availability === 'unavailable') return;
      if (history.length >= 8) {
        status.textContent = t('اكتملت ثماني رسائل. نزّل النتيجة ثم امسح الجلسة لبدء محادثة أخرى.', 'This conversation has eight turns. Download it, then clear the session to start another.');
        return;
      }
      const token = ++sequence;
      if (!controller) controller = new AbortController();
      const signal = controller.signal;
      active = true;
      run.disabled = true;
      cancel.hidden = false;
      status.textContent = t('جارٍ تشغيل النموذج على الجهاز…', 'Running the model on this device…');
      try {
        if (!session) {
          const ready = await window.LanguageModel.create({
            ...options(), signal,
            initialPrompts: history.flatMap(item => [
              { role: 'user', content: item.prompt },
              { role: 'assistant', content: item.reply }
            ]),
            monitor(monitor) {
              monitor.addEventListener('downloadprogress', event => {
                if (token !== sequence) return;
                const percent = Math.round(100 * event.loaded);
                if (Number.isFinite(percent)) status.textContent = t('تنزيل النموذج', 'Downloading the model') + ' · ' + percent + '%';
              });
            }
          });
          if (token !== sequence) { ready.destroy(); return; }
          session = ready;
          availability = 'available';
          run.textContent = t('أرسل إلى نموذج الجهاز', 'Send to device model');
        }
        const result = await session.prompt(value, { signal });
        if (token !== sequence) return;
        showResults(value, [[t('نموذج المتصفح', 'Browser model'), String(result)]]);
        if (input.value.trim() === value) input.value = '';
        status.textContent = t('اكتمل الرد على الجهاز. راجع دقة المعلومات قبل استخدامها.', 'Reply complete on this device. Check the information before using it.');
      } catch {
        if (token === sequence) {
          dispose();
          status.textContent = t('تعذّر إكمال الرد. جرّب نصًا أقصر أو امسح الجلسة أو اختر التلخيص المحلي.', 'Could not finish the reply. Try a shorter message, clear the session or try local summarization.');
          run.disabled = false;
          cancel.hidden = true;
        }
      } finally {
        if (token === sequence) {
          active = false;
          run.disabled = false;
          cancel.hidden = true;
        }
      }
    }

    mode.input.onchange = resetDisplay;
    language.input.onchange = resetDisplay;
    root.append(el('p', t('قارن ملخصين، أو عدّ الكلمات التي يكررها نصك. يمكنك أيضًا محادثة نموذج المتصفح إذا دعمه جهازك. تحفظ النتيجة بتنزيلها عندما تختار ذلك.',
      'Compare summaries or count repeated terms in your text. On supported devices you can also talk to the browser’s model. Download the result if you want to keep it.')),
      mode.wrapper, language.wrapper, help, inputLabel, bar(sample, run, cancel), status, output, toolsRow);
    toolsRow.append(bar(save, clear));
    save.disabled = true;
    configure(false);

    const dialog = $('modal');
    const observer = new MutationObserver(cleanup);
    function cleanup() {
      if (dialog.open && root.isConnected) return;
      observer.disconnect();
      dialog.removeEventListener('close', cleanup);
      dispose();
    }
    observer.observe($('content'), { childList: true });
    dialog.addEventListener('close', cleanup);
  }

  window.AtlasExperiments = Object.freeze({
    open(name) {
      if (name === 'lab') openLab();
      else if (name === 'arena') openArena();
    }
  });
})();
