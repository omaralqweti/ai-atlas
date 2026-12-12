const field = (form, control, label) => {
  const wrapper = el('label', label);
  control.setAttribute('aria-label', label);
  wrapper.append(control);
  form.append(wrapper);
  return control;
};

export function mission(initialGoal = '') {
  const form = el('form');
  form.className = 'v6-fields';
  const goal = field(form, el('textarea'), t('هدف المشروع', 'Project goal'));
  goal.maxLength = 120;
  goal.required = true;
  goal.value = initialGoal;
  const budget = field(form, el('input'), t('حد الاشتراك الشهري للأداة بالدولار (اختياري)', 'Monthly USD cap per tool (optional)'));
  budget.type = 'number';
  budget.min = '0';
  budget.step = '.01';
  const launch = el('button', t('أنشئ الخطة', 'Build plan'));
  launch.className = 'primary';
  const output = el('div');
  output.setAttribute('aria-live', 'polite');
  form.append(launch);
  form.onsubmit = event => {
    event.preventDefault();
    const query = goal.value.trim();
    if (!query) return goal.focus();
    const requirements = directoryRequirements(query, { cap: budget.value === '' ? undefined : budget.valueAsNumber });
    const free = requirements.free;
    const fits = tool => !needsEvidence(requirements) || atlasIntelligence.fits(directoryGraph().nodes.get(tool.id), requirements);
    // Rank without a budget first to preserve intent when pricing is missing.
    const plan = atlasExperience.plan(query, '', free, rankAdvisor(query, '', false), fits);
    output.replaceChildren();
    if (!plan) {
      output.append(el('p', t('اذكر مخرجًا محددًا مثل موقع أو عرض أو فيديو.', 'Name a concrete deliverable such as a website, presentation or video.')));
      return;
    }
    const chosen = [...new Map(plan.steps.filter(step => step.tool).map(step => [step.tool.id, step.tool])).values()];
    let estimate = 0, unknown = 0;
    for (const tool of chosen) {
      const price = verifiedPrice(tool);
      if (price?.[3]) continue;
      if (price) estimate += Number(price[0]);
      else unknown++;
    }
    output.append(el('p', t('اشتراكات شهرية معروفة (دولار): ', 'Known monthly subscriptions (USD): ') +
      estimate.toFixed(2) + t(' · أسعار غير معروفة: ', ' · unknown prices: ') + unknown +
      t(' · تقدير بافتراض البدء بالخطط المجانية الموثقة حيث تتوفر.', ' · Assumes verified free tiers where available.')));
    output.append(el('p', t('راجع مخرج كل مرحلة وحدود الأدوات قبل بدء المشروع.', 'Review each stage deliverable and tool limits before starting.')));
    output.append(atlasExperience.renderPlan(plan));
    output.append(button(t('افتح قائمة المهام القابلة للتعديل', 'Open editable checklist'), () =>
      flowBuilder.open({ title: plan.title, steps: atlasExperience.editableSteps(plan) })));
  };
  show(el('h2', 'Atlas Mission Control'), form, output);
  goal.focus();
}

export function universe() {
  const root = el('div');
  root.className = 'v6-universe';
  const controls = el('div');
  controls.className = 'bar';
  const search = el('input');
  search.type = 'search';
  search.setAttribute('aria-label', t('ابحث في الخريطة', 'Search the map'));
  search.placeholder = t('ابحث في الخريطة', 'Search the map');
  const categoryFilter = el('select');
  categoryFilter.setAttribute('aria-label', t('مجرة التصنيف', 'Category galaxy'));
  categoryFilter.add(new Option(t('كل التصنيفات', 'All categories'), ''));
  for (const [category, nodes] of directoryGraph().categories) categoryFilter.add(new Option(cat(nodes[0].tool), category));
  const canvas = el('canvas');
  canvas.width = 660;
  canvas.height = 380;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  const list = el('div');
  list.className = 'v6-tool-list';
  list.setAttribute('aria-label', t('نتائج الخريطة النصية', 'Text map results'));
  const info = el('div');
  info.setAttribute('aria-live', 'polite');
  let selected, spatial = false, rotation = .38;
  const project = (x, y, z) => {
    if (!spatial) return [x, y];
    const depth = z * Math.cos(rotation) - (x-330) * Math.sin(rotation);
    const scale = 530 / Math.max(180, 530 + depth);
    return [330 + ((x-330)*Math.cos(rotation) + z*Math.sin(rotation))*scale, 190 + (y-190)*scale];
  };
  let zoom = 1, xOffset = 0, yOffset = 0, nodes = [];
  const categories = [...new Set(tools.map(tool => tool.category))];
  const matches = () => {
    const q = atlasNormalizeV3(search.value);
    return tools.filter(tool => (!categoryFilter.value || tool.category === categoryFilter.value) &&
      (!q || atlasNormalizeV3([tool.name, focus(tool), cat(tool), tool.category].join(' ')).includes(q)));
  };
  function select(tool) {
    selected = tool;
    const profile = el('a', t('صفحة الأداة ↗', 'Tool profile ↗'));
    profile.href = snapshotIds.has(tool.id) ? './' + (ar ? 'ar' : 'en') + '/tools/' + tool.id + '/' : link(tool).href;
    const alternatives = directoryGraph().related(tool.id).slice(0, 4).map(edge => edge.node.tool);
    info.replaceChildren(el('h3', tool.name), el('p', focus(tool)), profile, el('p', t('أدوات من نفس التصنيف', 'Tools in the same category')));
    for (const candidate of alternatives) info.append(button(candidate.name, () => {
      search.value = '';
      categoryFilter.value = candidate.category;
      categoryFilter.onchange();
      select(candidate);
    }));
    draw();
  }
  function draw() {
    if (!ctx) return;
    const visible = new Set(matches());
    const dark = !document.body.classList.contains('light');
    ctx.fillStyle = dark ? '#091625' : '#e8f5fa';
    ctx.fillRect(0, 0, 660, 380);
    nodes = [];
    categories.forEach((category, index) => {
      const group = tools.filter(tool => tool.category === category && visible.has(tool));
      if (!group.length) return;
      const flatX = (73 + (index % 4) * 162 - 330) * zoom + 330 + xOffset;
      const flatY = (62 + Math.floor(index / 4) * 122 - 190) * zoom + 190 + yOffset;
      const depth = (index % 3 - 1) * 85;
      const [centerX, centerY] = project(flatX, flatY, depth);
      const hue = index * 31 % 360;
      ctx.font = '12px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = dark ? '#e5f5ff' : '#152a41';
      ctx.fillText(cat(group[0]), centerX, centerY - 39 * zoom);
      group.forEach((tool, i) => {
        const angle = i * 2.4;
        const radius = Math.sqrt(i + 1) * 7 * zoom;
        const [x,y] = project(flatX + Math.cos(angle)*radius, flatY + Math.sin(angle)*radius, depth + Math.sin(i)*30);
        ctx.strokeStyle = 'hsla(' + hue + ',70%,55%,.26)';
        ctx.beginPath(); ctx.moveTo(centerX, centerY); ctx.lineTo(x,y); ctx.stroke();
        ctx.fillStyle = tool === selected ? '#ffb950' : 'hsl(' + hue + ',72%,' + (dark ? 72 : 36) + '%)';
        ctx.beginPath(); ctx.arc(x,y,tool === selected ? 6 : 3.2,0,Math.PI*2); ctx.fill();
        nodes.push({ x,y,tool });
      });
    });
    const origin = nodes.find(node => node.tool === selected);
    if (origin) {
      const neighbors = new Set(directoryGraph().related(selected.id).slice(0,4).map(edge => edge.node.tool.id));
      ctx.strokeStyle = dark ? '#e7b953aa' : '#874900aa';
      for (const node of nodes.filter(item => neighbors.has(item.tool.id))) {
        ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(node.x, node.y); ctx.stroke();
      }
    }
  }
  const move = (dx,dy) => { xOffset += dx; yOffset += dy; draw(); };
  const dimension = button('3D', () => {
    spatial = !spatial;
    dimension.setAttribute('aria-pressed', String(spatial));
    draw();
  });
  dimension.setAttribute('aria-pressed', 'false');
  const rotate = direction => { if (spatial) { rotation += direction * .16; draw(); } else move(direction * 45,0); };
  controls.append(search, categoryFilter, dimension, button('+', () => { zoom = Math.min(3, zoom + .3); draw(); }),
    button('−', () => { zoom = Math.max(.7, zoom - .3); draw(); }),
    button('←', () => rotate(1)), button('→', () => rotate(-1)),
    button('↑', () => move(0,40)), button('↓', () => move(0,-40)),
    button(t('إعادة ضبط الخريطة', 'Reset map'), () => { zoom = 1; rotation = .38; xOffset = yOffset = 0; draw(); }));
  const tourStatus = el('output');
  tourStatus.setAttribute('aria-live', 'polite');
  let timer, stops = [], stopIndex = -1;
  function pauseTour() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = t('تشغيل الجولة', 'Play tour');
    play.setAttribute('aria-pressed', 'false');
  }
  function advance() {
    if (!stops.length || stopIndex === stops.length - 1) {
      const filtered = matches();
      stops = categoryFilter.value || search.value.trim() ? filtered :
        categories.map(category => filtered.find(tool => tool.category === category)).filter(Boolean);
      stopIndex = -1;
    }
    const tool = stops[++stopIndex];
    if (!tool) {
      tourStatus.textContent = t('لا توجد محطات تطابق البحث.', 'No matching stops.');
      pauseTour();
      return;
    }
    spatial = true;
    dimension.setAttribute('aria-pressed', 'true');
    // Center the selected category in the projected viewport without animating the camera.
    const index = categories.indexOf(tool.category);
    rotation = .38;
    zoom = 1;
    xOffset = 330 - (73 + index % 4 * 162) - Math.tan(rotation) * (index % 3 - 1) * 85;
    yOffset = 190 - (62 + Math.floor(index / 4) * 122);
    select(tool);
    tourStatus.textContent = t('محطة', 'Stop') + ' ' + (stopIndex + 1) + '/' + stops.length + ' · ' + cat(tool);
    if (stopIndex === stops.length - 1) pauseTour();
  }
  const play = button('', () => {
    if (timer !== undefined) { pauseTour(); return; }
    play.textContent = t('إيقاف الجولة مؤقتًا', 'Pause tour');
    play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => {
      if (document.hidden || !root.isConnected || !$('modal').open) pauseTour();
      else advance();
    }, 5000);
    advance();
  });
  pauseTour();
  const next = button(t('المحطة التالية', 'Next stop'), () => { pauseTour(); advance(); });
  controls.append(play, next, tourStatus);
  root.addEventListener('pointerdown', event => {
    if (event.target !== play) pauseTour();
  });
  root.addEventListener('keydown', event => {
    if (event.target !== play) pauseTour();
  });
  $('modal').addEventListener('close', pauseTour, {once:true});
  let pointer, dragged = false;
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (!dragged && Math.hypot(dx, dy) < 6) return;
    dragged = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (spatial) { rotation += dx / 125; draw(); }
    else move(dx * 660 / canvas.clientWidth, dy * 380 / canvas.clientHeight);
  };
  canvas.onlostpointercapture = () => { pointer = null; };
  canvas.onclick = event => {
    if (dragged) return;
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * 660 / box.width;
    const y = (event.clientY - box.top) * 380 / box.height;
    let closest, distance = 16;
    for (const node of nodes) {
      const d = Math.hypot(x - node.x, y - node.y);
      if (d < distance) { closest = node; distance = d; }
    }
    if (closest) select(closest.tool);
  };
  function refresh() {
    const filtered = matches();
    list.replaceChildren(...filtered.map(tool => button(tool.name, () => select(tool))));
    if (!filtered.length) list.append(el('p', t('لا توجد نتائج.', 'No results.')));
    draw();
  }
  search.oninput = categoryFilter.onchange = () => {
    pauseTour();
    stops = [];
    stopIndex = -1;
    selected = undefined;
    info.replaceChildren();
    tourStatus.textContent = '';
    refresh();
  };
  root.append(controls, canvas, info, list);
  show(el('h2', 'Atlas Universe'), el('p', t('استكشف التصنيفات أو اختر أداة من القائمة النصية.', 'Explore category clusters or select a tool from the text list.')), root);
  refresh();
  search.focus();
}

export function command() {
  const search = el('input');
  search.type = 'search';
  search.placeholder = t('ابحث عن أداة أو أمر…', 'Find a tool or command…');
  search.setAttribute('aria-label', search.placeholder);
  const results = el('div');
  results.className = 'v6-tool-list';
  const closeThen = action => () => { $('modal').close(); action(); };
  const commands = [
    ['Mission Control', mission], ['Atlas Agent', agent], ['Universe', universe], ['Local AI Lab', localLab], ['Prompt Studio', promptStudio],
    [t('المستشار', 'Advisor'), () => $('recommend').click()],
    [t('المفضلة', 'Favorites'), closeThen(() => { if (!onlyFav) $('fav').click(); $('directory').scrollIntoView(); })],
    [t('المقارنات', 'Comparisons'), () => $('compare').click()],
    [t('محرر المشاريع', 'Project workflows'), () => flowBuilder.open()],
    ['Atlas Studio', () => location.assign('./studio-v3.html')],
    [t('المجتمع', 'Community'), () => location.assign('./community.html')],
    [t('مكتبة البرومبتات', 'Prompt library'), () => $('atlas-prompts').click()],
    [t('الأكاديمية', 'Academy'), () => $('atlas-academy').click()],
    [t('اللغة', 'Language'), () => { $('lang').click(); command(); }],
    [t('المظهر', 'Theme'), closeThen(() => $('theme').click())]
  ];
  function refresh() {
    const q = atlasNormalizeV3(search.value);
    const actions = [...commands, ...tools.map(tool => [tool.name, () => details(tool)])];
    results.replaceChildren(...actions.filter(([label]) => !q || atlasNormalizeV3(label).includes(q))
      .slice(0, 16).map(([label, action]) => button(label, action)));
    if (!results.children.length) results.append(el('p', t('لا توجد نتائج.', 'No results.')));
  }
  search.oninput = refresh;
  search.onkeydown = event => {
    if (event.key === 'Enter') results.querySelector('button')?.click();
    if (event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('button')?.focus(); }
  };
  results.onkeydown = event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      (event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling || search)?.focus();
    }
  };
  show(el('h2', 'Atlas Command Center'), search, results);
  refresh();
  search.focus();
}

export function promptStudio(initialGoal = '') {
  const root = el('div');
  root.className = 'v6-fields';
  const task = field(root, el('select'), t('نوع المهمة', 'Task type'));
  for (const category of ['Writing', 'Research', 'Learning', 'Code', 'Design']) {
    const sample = tools.find(tool => tool.category === category);
    task.add(new Option(sample ? cat(sample) : category, category));
  }
  const goal = field(root, el('input'), t('الهدف', 'Goal'));
  goal.value = initialGoal;
  const context = field(root, el('textarea'), t('السياق', 'Context'));
  const style = field(root, el('input'), t('أسلوب الإجابة', 'Response format'));
  const limits = field(root, el('input'), t('القيود', 'Constraints'));
  const lang = field(root, el('select'), t('لغة البرومبت', 'Prompt language'));
  lang.add(new Option('العربية', 'ar'));
  lang.add(new Option('English', 'en'));
  lang.value = ar ? 'ar' : 'en';
  const output = field(root, el('textarea'), t('البرومبت القابل للتعديل', 'Editable prompt'));
  output.maxLength = 5000;
  for (const input of [goal, context, style, limits]) input.maxLength = 750;
  const suggestions = el('div');
  const status = el('p');
  status.setAttribute('role','status');
  const key = 'atlas-v6-prompts';
  const saved = field(root, el('select'), t('برومبتاتي المحلية', 'My local prompts'));
  function refresh() {
    saved.replaceChildren(new Option(t('اختر برومبتًا', 'Choose a prompt'), ''));
    personalList(key).forEach((value, i) => {
      if (typeof value === 'string') saved.add(new Option(value.split('\n')[0].slice(0, 80), String(i)));
    });
  }
  saved.onchange = () => { if (saved.value !== '') output.value = personalList(key)[Number(saved.value)] || ''; };
  root.append(button(t('أنشئ البرومبت', 'Build prompt'), () => {
    if (!goal.value.trim()) return goal.focus();
    const arabic = lang.value === 'ar';
    const headers = arabic ? ['الهدف','السياق','شكل الإجابة','القيود'] : ['Goal','Context','Response format','Constraints'];
    const values = [goal,context,style,limits].map((input,i) =>
      input.value.trim() ? headers[i] + ': ' + input.value.trim() : '').filter(Boolean);
    const steps = (arabic ? workflows : enSteps)[task.value] || [];
    output.value = [...values, ...(steps.length ? [arabic ? 'خطوات' : 'Steps', ...steps.map(step => '- ' + step)] : [])].join('\n');
    suggestions.replaceChildren(...rankAdvisor(goal.value, task.value, false).slice(0, 4).map(row =>
      button(row.tool.name, () => details(row.tool))));
  }), button(t('نسخ', 'Copy'), async () => {
    if (!output.value) return;
    try { await navigator.clipboard.writeText(output.value); status.textContent = t('تم النسخ.', 'Copied.'); }
    catch { output.focus(); output.select(); status.textContent = t('النص محدد للنسخ.', 'Text selected for copying.'); }
  }), button(t('حفظ محلي', 'Save locally'), () => {
    const value = output.value.trim();
    if (!value) return output.focus();
    try { localStorage.setItem(key, JSON.stringify([value, ...personalList(key).filter(x => x !== value)].slice(0, 30))); refresh();
      status.textContent = t('تم الحفظ على هذا الجهاز.', 'Saved on this device.');
    } catch { status.textContent = t('تعذّر الحفظ.', 'Could not save.'); }
  }), button(t('افتح مكتبة البرومبتات', 'Open Prompt Library'), () => $('atlas-prompts').click()), suggestions, status);
  refresh();
  show(el('h2', 'Atlas Prompt Studio'), el('p', t('منشئ محلي يعتمد على قوالب وقواعد.', 'Local builder using templates and rules.')), root);
  goal.focus();
}

function requestHistory(input) {
  const panel = el('details');
  panel.append(el('summary', t('سجل الطلبات على هذا الجهاز', 'Request history on this device')));
  const key = 'atlas-agent-history-v1';
  const optIn = 'atlas-agent-remember';
  const label = el('label');
  const remember = el('input');
  remember.type = 'checkbox';
  remember.checked = preferences.get(optIn) === '1';
  label.append(remember, document.createTextNode(t(' احفظ آخر 20 طلبًا على هذا المتصفح', ' Remember the last 20 requests in this browser')));
  const status = el('p');
  status.setAttribute('role', 'status');
  const list = el('ol');
  const actions = el('div');
  actions.className = 'bar';
  const valid = value => typeof value === 'string' && value.trim() && value.length <= 200;
  const read = () => personalList(key).filter(valid).slice(0, 20);
  function renderHistory() {
    const items = read();
    list.replaceChildren();
    for (const text of items) {
      const row = el('li');
      row.append(button(text, () => {
        input.value = text;
        input.dispatchEvent(new Event('input'));
        input.focus();
      }));
      list.append(row);
    }
    erase.disabled = download.disabled = !items.length;
  }
  function save(items) {
    try {
      if (items.length) localStorage.setItem(key, JSON.stringify(items));
      else localStorage.removeItem(key);
      renderHistory();
      status.textContent = t('عدد الطلبات المحفوظة: ', 'Saved requests: ') + items.length;
    } catch {
      status.textContent = t('تعذّر تحديث سجل الجهاز.', 'Could not update device history.');
      panel.open = true;
    }
  }
  remember.onchange = () => {
    preferences.set(optIn, remember.checked ? '1' : '0');
    if ((preferences.get(optIn) === '1') !== remember.checked) {
      remember.checked = !remember.checked;
      status.textContent = t('تعذّر حفظ التفضيل.', 'Could not store this preference.');
    }
  };
  const download = button(t('تصدير السجل', 'Export history'), () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(read())], {type:'application/json'}));
    const link = el('a');
    link.href = url;
    link.download = 'atlas-requests.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const erase = button(t('مسح السجل', 'Clear history'), () => {
    if (confirm(t('حذف كل الطلبات المحفوظة هنا؟', 'Delete all requests saved here?'))) save([]);
  });
  const file = el('input');
  file.type = 'file';
  file.accept = 'application/json,.json';
  file.setAttribute('aria-label', t('استيراد سجل الطلبات', 'Import request history'));
  file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    file.value = '';
    try {
      if (selected.size > 32768) throw Error();
      const rows = JSON.parse(await selected.text());
      if (!Array.isArray(rows) || !rows.length || rows.length > 20 || !rows.every(valid)) throw Error();
      const merged = [...new Set([...read(), ...rows.map(text => text.trim())])];
      if (merged.length > 20) {
        status.textContent = t('يتجاوز المجموع 20 طلبًا. احتفظ بنسخة قبل مسح السجل.', 'More than 20 requests. Export a copy before clearing history.');
        return;
      }
      save(merged);
    } catch {
      status.textContent = t('ملف سجل غير صالح.', 'Invalid request history file.');
    }
  };
  actions.append(download, erase);
  panel.append(label, list, actions, el('p', t('استيراد سجل JSON', 'Import JSON history')), file, status);
  renderHistory();
  return {panel, record(query) {
    if (preferences.get(optIn) === '1' && valid(query)) {
      save([query, ...read().filter(item => item !== query)].slice(0, 20));
    }
  }};
}

export function agent() {
  const form = el('form');
  form.className = 'v6-fields';
  const input = field(form, el('textarea'), t('وش تريد تنجز؟', 'What do you want to do?'));
  input.required = true;
  input.maxLength = 200;
  const submit = el('button', t('حلّل الطلب', 'Analyze request'));
  const result = el('div');
  result.setAttribute('aria-live', 'polite');
  const history = requestHistory(input);
  input.oninput = () => result.replaceChildren();
  form.append(submit);
  form.onsubmit = event => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) return;
    history.record(query);
    const action = atlasIntelligence.intent(query);
    const named = atlasIntelligence.named(query, tools);
    result.replaceChildren();
    const offer = (arLabel, enLabel, execute) => result.append(button(t(arLabel,enLabel), execute));
    if (action === 'compare') {
      if (named.length < 2 || named.length > 4) {
        result.append(el('p', t('اذكر اسم أداتين إلى أربع أدوات كما تظهر في الدليل.', 'Name two to four tools as listed in the directory.')));
      } else offer('افتح المقارنة', 'Open comparison', () => {
        const address = new URL('./', location.href);
        address.searchParams.set('c', named.map(tool => tool.id).join(','));
        address.searchParams.set('lang', ar ? 'ar' : 'en');
        location.assign(address);
      });
      return;
    }
    if (action === 'mission') return offer('افتح الخطة', 'Open plan', () => mission(query.slice(0,120)));
    if (action === 'prompt') return offer('افتح منشئ البرومبت', 'Open Prompt Studio', () => promptStudio(query));
    if (action === 'alternatives' && named.length === 1) return offer('اعرض البدائل المجانية لـ ' + named[0].name,
      'Show free alternatives to ' + named[0].name, () => atlasDiscovery.discoverAlternatives(named[0]));
    if (action === 'favorite' || action === 'project') {
      if (!named.length) {
        result.append(el('p', t('اذكر أسماء الأدوات التي تريد إضافتها.', 'Name the tools you want to add.')));
        return;
      }
      if (action === 'favorite') return offer('أضف للمفضلة: ' + named.map(tool => tool.name).join(', '),
        'Add to favorites: ' + named.map(tool => tool.name).join(', '), () => {
          const updated = new Set([...favorites, ...named.map(tool => tool.id)]);
          try {
            localStorage.setItem('atlasFavorites', JSON.stringify([...updated]));
            favorites = updated;
            render();
            result.replaceChildren(el('p', t('تمت الإضافة إلى المفضلة.', 'Added to favorites.')));
          } catch { result.replaceChildren(el('p', t('تعذّر الحفظ المحلي.', 'Local save failed.'))); }
        });
      return offer('راجعها في مسار عمل جديد', 'Review in a new workflow', () => flowBuilder.open({ title: query.slice(0,120),
        steps: named.slice(0,12).map(tool => ({ title: tool.name, category: tool.category, tool: tool.id, done: false })) }));
    }
    const drawMatches = () => {
      if (!form.isConnected || !$('modal').open || input.value.trim() !== query) return;
      result.replaceChildren();
      const rows = rankAdvisor(query, '', false);
      if (!rows.length) result.append(el('p', t('لم أجد مطابقة موثّقة. جرّب ذكر المهمة أو اسم الأداة.', 'No documented match. Try naming the task or tool.')));
      for (const row of rows) {
        result.append(button(row.tool.name, () => details(row.tool)),
          el('p', (row.matches.join(' · ') || cat(row.tool)) + ' · ' + priceSummary(row.tool)));
      }
    };
    drawMatches();
    enhanceRanking(query, drawMatches);
  };
  show(el('h2', 'Atlas Agent'), el('p', t('مساعد محلي يستخدم قواعد وبيانات الدليل. راجع الإجراء واضغط لتنفيذه.',
    'A local assistant using rules and catalog evidence. Review an action and select it to run it.')), form, result, history.panel);
  input.focus();
}

export async function localLab() {
  const { models, labTasks, modelCache, keywordCandidates, topicLabels, sentenceList, localAudioSamples } = await import('./atlas-models.js?v=11.8');
  const form = el('form');
  form.className = 'v6-fields';
  const operation = field(form, el('select'), t('المهمة', 'Task'));
  for (const [key, [, arabic, english]] of Object.entries(labTasks)) operation.add(new Option(t(arabic, english), key));
  const a = field(form, el('textarea'), t('النص الأول', 'First text'));
  const b = field(form, el('textarea'), t('النص الثاني', 'Second text'));
  const topics = field(form, el('textarea'), t('الفئات المرشّحة', 'Candidate topics'));
  topics.maxLength = 500;
  const file = field(form, el('input'), t('ملف محلي', 'Local file'));
  file.type = 'file';
  a.maxLength = b.maxLength = 1000;
  a.required = true;
  const source = el('a');
  const help = el('p');
  const cached = el('p');
  const device = el('p');
  device.setAttribute('role','status');
  const status = el('p');
  status.setAttribute('role','status');
  const result = el('output');
  result.style.whiteSpace = 'pre-wrap';
  result.setAttribute('aria-live','polite');
  const progress = el('progress');
  progress.max = 100;
  progress.hidden = true;
  progress.setAttribute('aria-label', t('تقدم الملف الجاري', 'Current file progress'));
  const run = el('button', t('وافق وشغّل النموذج', 'Approve and run model'));
  const dialog = $('modal');
  let worker, loadedModel, timer, idle, token = 0;
  const currentModel = () => models[labTasks[operation.value][0]];

  function finish() {
    clearTimeout(timer);
    progress.hidden = true;
    run.disabled = operation.disabled = clear.disabled = false;
    file.disabled = !labTasks[operation.value][3];
    cancel.disabled = true;
  }
  function stop() {
    token++;
    clearTimeout(idle);
    worker?.terminate();
    worker = loadedModel = null;
    finish();
  }
  const cancel = button(t('إلغاء التشغيل', 'Cancel run'), () => {
    stop();
    status.textContent = t('ألغيت العملية.', 'Cancelled.');
    refreshCache();
  });
  cancel.type = 'button';
  cancel.disabled = true;
  const clear = button(t('أزل ملفات النموذج من التخزين', 'Remove cached model files'), async () => {
    stop();
    clear.disabled = run.disabled = operation.disabled = true;
    try {
      if (!window.caches) throw Error('no cache');
      await modelCache(currentModel(), true);
      status.textContent = t('أزيلت ملفات النموذج المخزنة في أطلس.', 'Cached model files removed from Atlas.');
    } catch {
      status.textContent = t('تعذّرت إدارة التخزين في هذا المتصفح.', 'Could not manage cache storage in this browser.');
    } finally {
      clear.disabled = run.disabled = operation.disabled = false;
      refreshCache();
    }
  });
  clear.type = 'button';
  const checkDevice = button(t('افحص التوافق والمساحة', 'Check compatibility and storage'), async () => {
    const model = currentModel();
    const kind = labTasks[operation.value][3];
    const supported = typeof Worker === 'function' && typeof WebAssembly === 'object' &&
      (kind !== 'image' || typeof createImageBitmap === 'function') &&
      (kind !== 'audio' || typeof OfflineAudioContext === 'function');
    if (!supported) {
      device.textContent = t('بعض تقنيات المتصفح اللازمة غير متاحة لهذه المهمة.', 'This browser lacks some of the required features.');
      return;
    }
    let estimate, ready;
    try {
      [estimate, ready] = await Promise.all([navigator.storage?.estimate?.(), modelCache(model)]);
    } catch { /* A storage estimate is optional. */ }
    if (currentModel() !== model) return;
    device.textContent = t('ميزات المتصفح الأساسية متاحة. لا يتطلب هذا الوضع بطاقة رسوميات.', 'Required browser features are available. This mode uses the CPU.');
    if (estimate?.quota && Number.isFinite(estimate.usage)) {
      device.textContent += t(' المساحة التقريبية المتاحة لهذا الموقع: ', ' Estimated browser storage available: ') +
        Math.max(0, Math.floor((estimate.quota - estimate.usage) / 1e6)) + ' MB.';
      if (!ready && estimate.quota - estimate.usage < model.bytes) {
        device.textContent += t(' قد لا تكفي لحفظ الأوزان.', ' It may be too small to cache the weights.');
      }
    }
    device.textContent += t(' تعتمد الذاكرة المطلوبة على الجهاز والمتصفح.', ' Memory use depends on the device and browser.');
  });
  checkDevice.type = 'button';
  async function refreshCache() {
    const model = currentModel();
    try {
      const ready = await modelCache(model);
      if (currentModel() === model) cached.textContent = ready ? t('أوزان النموذج مخزّنة في هذا المتصفح.', 'Model weights are cached in this browser.') :
        t('أوزان النموذج غير مخزّنة بالكامل.', 'Model weights are not fully cached.');
    } catch {
      if (currentModel() === model) cached.textContent = t('حالة التخزين غير متاحة.', 'Cache status unavailable.');
    }
  }
  function describe() {
    const model = currentModel();
    if (loadedModel && loadedModel !== model) stop();
    source.textContent = model.id.split('/')[1] + ' · ' + model.license;
    source.href = model.source;
    const similarity = operation.value === 'similarity';
    const kind = labTasks[operation.value][3];
    a.required = !kind;
    a.parentElement.hidden = !!kind;
    a.parentElement.style.display = kind ? 'none' : '';
    topics.required = operation.value === 'topic';
    topics.parentElement.hidden = !topics.required;
    topics.parentElement.style.display = topics.required ? '' : 'none';
    b.required = similarity;
    b.parentElement.hidden = !similarity;
    b.parentElement.style.display = similarity ? '' : 'none';
    file.value = '';
    file.required = !!kind;
    file.disabled = !kind;
    file.accept = kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'audio/*';
    file.parentElement.hidden = !kind;
    file.parentElement.style.display = kind ? '' : 'none';
    help.textContent = t(
      `أوزان النموذج: ${(model.bytes / 1e6).toFixed(1)} ميغابايت، بالإضافة إلى ملفات التهيئة وWASM. يبدأ التنزيل عند التشغيل. تبقى المدخلات في متصفحك.`,
      `Model weights: ${(model.bytes / 1e6).toFixed(1)} MB plus configuration and WASM. Running approves download. Input stays in your browser.`);
    if (kind === 'image') help.textContent += t(' اختر JPEG أو PNG أو WebP حتى 10 ميغابايت. الأسماء من ImageNet بالإنجليزية.', ' Choose a JPEG, PNG or WebP up to 10 MB. Labels are in English from ImageNet.');
    if (kind === 'audio') help.textContent += t(' اختر تسجيلًا إنجليزيًا حتى 30 ثانية و10 ميغابايت. راجع دقة التفريغ.', ' Choose English audio up to 30 seconds and 10 MB. Review the transcript for errors.');
    if (topics.required) help.textContent += t(' أدخل من فئتين إلى ثماني فئات تفصل بينها فواصل أو أسطر. يعرض النموذج أقرب فئة في المعنى.', ' Enter two to eight topics separated by commas or lines. The model returns the closest semantic match.');
    if (operation.value === 'keywords') help.textContent += t(' يرتّب النموذج حتى 24 كلمة مرشحة من النص ويعرض أقرب خمس كلمات لمعناه.', ' Ranks up to 24 candidate words from the text and returns up to five by semantic similarity.');
    if (operation.value === 'summary') help.textContent += t(' أدخل جملتين على الأقل. يختار النموذج جملًا أصلية من النص.', ' Provide at least two sentences. The model selects original sentences.');
    if (operation.value === 'generation') help.textContent += t(' جرّب تعليمات إنجليزية قصيرة وراجع الناتج.', ' Try a short English instruction and review the output.');
    result.textContent = status.textContent = device.textContent = '';
    refreshCache();
  }
  operation.onchange = describe;
  const watch = new MutationObserver(() => {
    if (form.isConnected) return;
    stop();
    watch.disconnect();
    dialog.removeEventListener('close', stop);
  });
  dialog.addEventListener('close', stop);
  form.onsubmit = async event => {
    event.preventDefault();
    const task = operation.value;
    const kind = labTasks[task][3];
    const chosen = file.files[0];
    const texts = [a.value.trim(), task === 'topic' ? topics.value : b.value.trim()];
    if (task === 'keywords' && !keywordCandidates(texts[0]).length) {
      status.textContent = t('أدخل نصًا يحتوي على كلمات دالّة من ثلاثة أحرف أو أكثر.', 'Include meaningful words of three or more letters.');
      return;
    }
    if (task === 'topic' && !topicLabels(texts[1]).length) {
      status.textContent = t('أدخل من فئتين إلى ثماني فئات مختلفة، حتى 60 حرفًا لكل فئة.', 'Enter two to eight distinct topics, up to 60 characters each.');
      topics.focus();
      return;
    }
    if (!kind && (!texts[0] || (task === 'similarity' && !texts[1]))) return;
    if (kind && (!chosen?.size || chosen.size > 10_000_000)) {
      status.textContent = t('اختر ملفًا صالحًا حتى 10 ميغابايت.', 'Choose a valid file up to 10 MB.');
      return;
    }
    if (kind === 'image' && !/^image\/(?:jpeg|png|webp)$/.test(chosen.type)) {
      status.textContent = t('اختر صورة JPEG أو PNG أو WebP.', 'Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (task === 'summary' && sentenceList(texts[0]).length < 2) {
      status.textContent = t('أدخل جملتين منفصلتين على الأقل.', 'Enter at least two separate sentences.');
      return;
    }
    if (currentModel() === models.flan && /\p{Script=Arabic}/u.test(texts[0])) {
      status.textContent = t('تحتاج هذه المهمة إلى نص إنجليزي.', 'This task requires English input.');
      return;
    }
    clearTimeout(idle);
    const request = ++token;
    result.textContent = '';
    run.disabled = operation.disabled = clear.disabled = true;
    file.disabled = true;
    cancel.disabled = false;
    progress.hidden = false;
    progress.removeAttribute('value');
    status.textContent = t('جارٍ تجهيز النموذج…', 'Preparing the model…');
    let samples;
    if (kind === 'audio') {
      status.textContent = t('جارٍ تجهيز التسجيل محليًا…', 'Preparing audio locally…');
      try { samples = await localAudioSamples(chosen); }
      catch {
        if (request !== token) return;
        finish();
        status.textContent = t('تعذّرت قراءة التسجيل. جرّب ملف WAV أو MP3 مدته 30 ثانية أو أقل.', 'Could not read the audio. Try a WAV or MP3 of 30 seconds or less.');
        return;
      }
      if (request !== token || !dialog.open || !form.isConnected) return;
    }
    const failed = () => {
      stop();
      status.textContent = t('تعذّر تشغيل النموذج. تحقّق من الاتصال ومساحة التخزين وتوافق المتصفح.', 'Could not run the model. Check connectivity, storage and browser compatibility.');
      refreshCache();
    };
    try {
      worker ??= new Worker(new URL('./search-worker.js?v=11.8', import.meta.url), { type: 'module' });
      loadedModel = currentModel();
    }
    catch { failed(); return; }
    worker.onerror = failed;
    timer = setTimeout(failed, 180000);
    worker.onmessage = ({ data }) => {
      if (data.failed || data.needsSentences) return failed();
      if (Number.isFinite(data.progress)) {
        progress.value = data.progress;
        status.textContent = t('معالجة الملف: ', 'Processing file: ') + (data.file || '');
        return;
      }
      finish();
      idle = setTimeout(stop, 30000);
      status.textContent = t('اكتملت المعالجة.', 'Run complete.');
      if (Number.isFinite(data.similarity)) result.textContent = t('تشابه جيب التمام: ', 'Cosine similarity: ') + data.similarity.toFixed(3);
      else if (Array.isArray(data.labels)) result.textContent = data.labels.map(({label, score}) =>
        label + ' · ' + new Intl.NumberFormat(ar ? 'ar-OM' : 'en', {style:'percent', maximumFractionDigits:1}).format(score)
      ).join('\n');
      else if (Object.hasOwn(data, 'label')) result.textContent = data.label === 'positive' ? t('إيجابي', 'Positive') :
        data.label === 'negative' ? t('سلبي', 'Negative') : t('تصنيف غير محسوم.', 'Classification inconclusive.');
      else result.textContent = data.text || t('لم ينتج النموذج نصًا.', 'The model returned no text.');
      refreshCache();
    };
    if (samples) worker.postMessage({lab:true, operation:task, samples}, [samples.buffer]);
    else if (kind === 'image') worker.postMessage({lab:true, operation:task, file:chosen});
    else worker.postMessage({lab:true, operation:task, texts});
  };
  form.append(source, help, cached, checkDevice, device, run, cancel, clear, progress, status, result);
  show(el('h2','Atlas Local AI Lab'), form);
  watch.observe($('content'), { childList: true });
  describe();
  a.focus();
}
