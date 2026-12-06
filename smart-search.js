// Hybrid search augments instant keyword results when local inference is available.
(() => {
  'use strict';

  const search = $('search');
  const basicScore = atlasScoreV3;
  const workerUrl = new URL('./search-worker.js?v=11', document.currentScript.src);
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
  let requireFree = false;
  let requestId = 0;
  let scoreQuery = '';
  let scores = new Map();

  function describeTool(tool) {
    return [
      tool.name,
      tool.category,
      tool.category_ar,
      tool.focus,
      toolFocus.get(tool.focus),
      tool.description_ar,
      ...(featuredTools[tool.id] || []),
      ...taskTags(tool).flatMap(
        row => row.slice(0, 2)
      )
    ].filter(Boolean).join(' | ');
  }

  function finish({ id, scores: ranked }) {
    if (id !== requestId) return;
    clearTimeout(timeout);
    window.atlasLoading?.(false);
    if (!ranked) {
      retryAt = Date.now() + 120000;
      releaseWorker();
      return;
    }
    if (scoreQuery !== search.value.trim()) return;
    idle = setTimeout(releaseWorker, 45000);
    scores = new Map(ranked);
    refreshDirectoryRanking();
  }

  function releaseWorker() {
    worker?.terminate();
    worker = null;
  }

  function stopWorker() {
    releaseWorker();
    finish({ id: requestId });
  }

  atlasScoreV3 = (tool, query) => {
    const basic = basicScore(tool, query);
    if (query === scoreQuery && requireFree && verifiedPrice(tool)?.[3] !== true) return 0;
    const semantic = query === scoreQuery ? scores.get(tool.id) : undefined;
    return atlasIntelligence.signal(basic, semantic);
  };

  function updateSearch() {
    clearTimeout(timer);
    clearTimeout(timeout);
    clearTimeout(idle);
    const id = ++requestId;
    const query = search.value.trim();
    scores = new Map();
    scoreQuery = query;
    requireFree = atlasFreeIntent(query);
    worker?.postMessage({ id });
    window.atlasLoading?.(false);
    refreshDirectoryRanking();

    const prefix = atlasNormalizeV3(query);
    const matches = prefix ? tools.filter(tool => atlasNormalizeV3(tool.name).startsWith(prefix)) : [];
    suggestions.replaceChildren(...matches.slice(0, 6).map(tool => new Option(tool.name)));
    const exactName = matches.some(tool => atlasNormalizeV3(tool.name) === prefix);
    if (preferences.get('atlas-semantic-enabled') !== '1' || exactName || query.length < 3 || !tools.length || Date.now() < retryAt || navigator.connection?.saveData ||
        /^(slow-)?2g$/.test(navigator.connection?.effectiveType || '') ||
        navigator.onLine === false || typeof Worker !== 'function') {
      idle = setTimeout(releaseWorker, 45000);
      return;
    }

    timer = setTimeout(() => {
      try {
        if (!worker) {
          worker = new Worker(workerUrl, { type: 'module' });
          worker.onmessage = ({ data }) => {
            if (!data.stage) return finish(data);
            if (data.id === requestId) window.atlasLoading?.(true, data.stage);
          };
          worker.onerror = stopWorker;
        }
        window.atlasLoading?.(true);
        timeout = setTimeout(stopWorker, 45000);
        worker.postMessage({
          id, query: atlasSemanticLanguage.query(query),
          catalog: tools.map(tool => [tool.id, atlasSemanticLanguage.passage(describeTool(tool), tool.category)])
        });
      } catch {
        stopWorker();
      }
    }, 450);
  }

  const semanticToggle = el('button');
  semanticToggle.type = 'button';
  semanticToggle.className = 'atlas-semantic-toggle';
  function semanticLabel() {
    const enabled = preferences.get('atlas-semantic-enabled') === '1';
    semanticToggle.setAttribute('aria-pressed', String(enabled));
    semanticToggle.textContent = enabled ? t('أوقف البحث الدلالي', 'Turn off semantic search') :
      t('فعّل البحث الدلالي (تنزيل نحو 135 ميغابايت)', 'Enable semantic search (about 135 MB download)');
  }
  semanticToggle.onclick = () => {
    const enabled = preferences.get('atlas-semantic-enabled') === '1';
    preferences.set('atlas-semantic-enabled', enabled ? '0' : '1');
    if (enabled) releaseWorker();
    semanticLabel();
    updateSearch();
  };
  search.closest('.atlas-search').after(semanticToggle);
  semanticLabel();

  search.oninput = updateSearch;

  const originalLabels = labels;
  function updatePlaceholder() {
    search.placeholder = ar ? 'وش تريد تنجز؟ صف احتياجك…' : 'What do you want to achieve?';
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

