// Hybrid search augments instant keyword results when local inference is available.
(() => {
  'use strict';

  const search = $('search');
  const workerUrl = new URL('./search-worker.js?v=11.8', document.currentScript.src);
  const suggestions = document.createElement('datalist');
  suggestions.id = 'atlas-search-suggestions';
  search.after(suggestions);
  search.setAttribute('list', suggestions.id);
  search.maxLength = 200;
  let worker;
  let timer;
  let timeout;
  let idle;
  let retryAt = 0;
  let requestId = 0;
  let catalog;
  let passages;
  let active;
  const results = new Map();

  function describeTool(tool) {
    return atlasSemanticLanguage.passage([
      tool.name, tool.category, tool.category_ar, tool.focus,
      tool.focus_ar || toolFocus.get(tool.focus), tool.description_ar, tool.description_en,
      ...(featuredTools[tool.id] || []),
      ...taskTags(tool).flatMap(row => row.slice(0, 2))
    ].filter(Boolean).join(' | '), tool.category);
  }

  function releaseWorker() {
    worker?.terminate();
    worker = null;
  }

  function cancel() {
    clearTimeout(timer);
    clearTimeout(timeout);
    worker?.postMessage({ id: ++requestId });
    active = null;
    window.atlasLoading?.(false);
    clearTimeout(idle);
    idle = setTimeout(releaseWorker, 45000);
  }

  function stopWorker() {
    cancel();
    releaseWorker();
    retryAt = Date.now() + 120000;
  }

  semanticValue = (tool, query) => catalog === tools ? results.get(query)?.get(tool.id) : undefined;

  enhanceRanking = (query, redraw, fromSearch = false) => {
    const normalized = atlasNormalizeV3(query);
    if (preferences.get('atlas-semantic-enabled') !== '1' || query.length < 3 || !tools.length ||
        Date.now() < retryAt || navigator.connection?.saveData ||
        /^(slow-)?2g$/.test(navigator.connection?.effectiveType || '') ||
        navigator.onLine === false || typeof Worker !== 'function' ||
        tools.some(tool => atlasNormalizeV3(tool.name) === normalized)) return;
    if (catalog !== tools) {
      catalog = tools;
      passages = tools.map(tool => [tool.id, describeTool(tool)]);
      results.clear();
    }
    if (results.has(query)) return;
    cancel();
    clearTimeout(idle);
    const id = requestId;
    const pending = { id, query, catalog, redraw, fromSearch };
    active = pending;
    timer = setTimeout(() => {
      if (active !== pending) return;
      try {
        if (!worker) {
          worker = new Worker(workerUrl, { type: 'module' });
          worker.onmessage = ({ data }) => {
            if (!active || data.id !== active.id) return;
            if (data.stage) {
              if (active.fromSearch) window.atlasLoading?.(true, data.stage);
              return;
            }
            const complete = active;
            cancel();
            if (!data.scores) { stopWorker(); return; }
            if (tools !== complete.catalog) return;
            if (results.size >= 8) results.delete(results.keys().next().value);
            results.set(complete.query, new Map(data.scores));
            complete.redraw();
          };
          worker.onerror = stopWorker;
        }
        if (fromSearch) window.atlasLoading?.(true);
        timeout = setTimeout(stopWorker, 120000);
        worker.postMessage({ id, query: atlasSemanticLanguage.query(query), catalog: passages });
      } catch {
        stopWorker();
      }
    }, fromSearch ? 450 : 0);
  };

  function updateSearch() {
    cancel();
    const query = search.value.trim();
    refreshDirectoryRanking();
    const prefix = atlasNormalizeV3(query);
    const matches = prefix ? tools.filter(tool => atlasNormalizeV3(tool.name).startsWith(prefix)) : [];
    suggestions.replaceChildren(...matches.slice(0, 6).map(tool => new Option(tool.name)));
    enhanceRanking(query, () => {
      if (search.value.trim() === query) refreshDirectoryRanking();
    }, true);
  }

  const semanticToggle = $('atlas-semantic-toggle');
  function semanticLabel() {
    const enabled = preferences.get('atlas-semantic-enabled') === '1';
    semanticToggle.setAttribute('aria-pressed', String(enabled));
    semanticToggle.textContent = enabled ? t('أوقف البحث الدلالي', 'Turn off semantic search') :
      t('فعّل البحث الدلالي (تنزيل نحو 135 ميغابايت)', 'Enable semantic search (about 135 MB download)');
  }
  semanticToggle.onclick = () => {
    const enabled = preferences.get('atlas-semantic-enabled') === '1';
    preferences.set('atlas-semantic-enabled', enabled ? '0' : '1');
    if (enabled) { results.clear(); cancel(); releaseWorker(); }
    semanticLabel();
    updateSearch();
  };
  semanticLabel();

  search.oninput = updateSearch;

  const originalLabels = labels;
  function updatePlaceholder() {
    search.placeholder = ar ? 'ابحث باسم الأداة أو صِف مهمتك…' : 'What do you want to achieve?';
    search.setAttribute('aria-label', search.placeholder);
  }
  labels = function () {
    originalLabels();
    updatePlaceholder();
    semanticLabel();
  };
  updatePlaceholder();

  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || $('modal').open) return;
    event.preventDefault();
    openV6('command');
  });
})();

// AI ATLAS — Smart Search Loading Indicator

(() => {
  const style = document.createElement('style');

  style.textContent = `
    #atlas-ai-loading {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 15px;
      margin: 10px 0;
      border: 1px solid #87e6d144;
      border-radius: 12px;
      background: #87e6d10c;
      color: var(--accent);
      font-size: 13px;
    }

    #atlas-ai-loading[hidden] {
      display: none;
    }

    .atlas-ai-spinner {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
      border: 3px solid #87e6d133;
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: atlasSpin .8s linear infinite;
    }

    @media (prefers-reduced-motion: reduce) {
      .atlas-ai-spinner { animation: none; }
    }

    @keyframes atlasSpin {
      to { transform: rotate(360deg); }
    }
  `;

  document.head.append(style);

  const loader = document.createElement('div');
  loader.id = 'atlas-ai-loading';
  loader.hidden = true;
  loader.setAttribute('role', 'status');

  const spinner = document.createElement('span');
  spinner.className = 'atlas-ai-spinner';
  spinner.setAttribute('aria-hidden', 'true');

  const message = document.createElement('span');

  loader.append(spinner, message);

  $('search').closest('.atlas-search').after(loader);

  window.atlasLoading = function(active, stage) {
    message.textContent = ar
      ? 'جاري تحليل طلبك بالذكاء الاصطناعي...'
      : 'AI is analyzing your request...';

    if (stage === 'model') message.textContent = ar ? 'جارٍ تهيئة نموذج البحث الدلالي…' : 'Preparing the semantic search model…';
    if (stage === 'ranking') message.textContent = ar ? 'جارٍ ترتيب النتائج حسب المعنى…' : 'Ranking results by meaning…';
    loader.hidden = !active;
  };
})();

