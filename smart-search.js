// Hybrid search augments instant keyword results when local inference is available.
(() => {
  'use strict';

  const search = $('search');
  const basicScore = atlasScoreV3;
  const workerUrl = new URL('./search-worker.js?v=3.0', document.currentScript.src);
  const suggestions = document.createElement('datalist');
  suggestions.id = 'atlas-search-suggestions';
  search.after(suggestions);
  search.setAttribute('list', suggestions.id);
  search.maxLength = 200;
  let worker;
  let timer;
  let timeout;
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
    if (!ranked || scoreQuery !== search.value.trim()) return;
    scores = new Map(ranked);
    render();
  }

  function stopWorker() {
    worker?.terminate();
    worker = null;
    finish({ id: requestId });
  }

  atlasScoreV3 = (tool, query) => {
    const basic = basicScore(tool, query);
    if (atlasFreeIntent(query) && verifiedPrice(tool)?.[3] !== true) return 0;
    const semantic = query === scoreQuery ? scores.get(tool.id) : undefined;
    return basic + Math.max(0, ((semantic ?? 0) - 0.82) * 125);
  };

  function updateSearch() {
    clearTimeout(timer);
    clearTimeout(timeout);
    const id = ++requestId;
    const query = search.value.trim();
    scores = new Map();
    scoreQuery = query;
    worker?.postMessage({ id });
    window.atlasLoading?.(false);
    render();

    const prefix = atlasNormalizeV3(query);
    const matches = prefix ? tools.filter(tool => atlasNormalizeV3(tool.name).startsWith(prefix)) : [];
    suggestions.replaceChildren(...matches.slice(0, 6).map(tool => new Option(tool.name)));
    if (query.length < 3 || !tools.length || navigator.connection?.saveData ||
        navigator.onLine === false || typeof Worker !== 'function') return;

    timer = setTimeout(() => {
      try {
        if (!worker) {
          worker = new Worker(workerUrl, { type: 'module' });
          worker.onmessage = ({ data }) => finish(data);
          worker.onerror = stopWorker;
        }
        window.atlasLoading?.(true);
        timeout = setTimeout(stopWorker, 45000);
        worker.postMessage({ id, query, catalog: tools.map(tool => [tool.id, describeTool(tool)]) });
      } catch {
        stopWorker();
      }
    }, 450);
  }

  search.addEventListener('input', updateSearch);

  const originalLabels = labels;
  function updatePlaceholder() {
    search.placeholder = ar ? 'وش تريد تنجز؟ صف احتياجك…' : 'What do you want to achieve?';
    search.setAttribute('aria-label', search.placeholder);
  }
  labels = function () {
    originalLabels();
    updatePlaceholder();
  };
  updatePlaceholder();

  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' || $('modal').open) return;
    event.preventDefault();
    search.focus();
    search.select();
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

  window.atlasLoading = function(active) {
    message.textContent = ar
      ? 'جاري تحليل طلبك بالذكاء الاصطناعي...'
      : 'AI is analyzing your request...';

    loader.hidden = !active;
  };
})();

