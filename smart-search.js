
// AI ATLAS — SMART SEARCH V5
// Hybrid multilingual semantic search

(() => {
  'use strict';

  const MODEL = 'Xenova/multilingual-e5-small';

  let extractor = null;
  let loading = null;
  let timer = null;
  let requestId = 0;
  let semanticScores = new Map();

  const embeddings = new Map();
  // Versioned, bounded persistent cache; storage failure is non-fatal.
  const CACHE_KEY = 'atlas-e5-q8-v1';
  const MAX_CACHE = 250;
  let cacheDirty = false;
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    if (Array.isArray(saved)) for (const entry of saved.slice(-MAX_CACHE)) {
      if (Array.isArray(entry) && typeof entry[0] === 'string' &&
          Array.isArray(entry[1]) && entry[1].length === 384 &&
          entry[1].every(Number.isFinite)) {
        embeddings.set(entry[0], Float32Array.from(entry[1]));
      }
    }
  } catch { /* private browsing or invalid cache */ }
  function persistEmbeddings() {
    if (!cacheDirty) return;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(
        [...embeddings].slice(-MAX_CACHE).map(([key, vector]) => [key, Array.from(vector)])
      ));
      cacheDirty = false;
    } catch { /* quota exceeded: keep memory fallback */ }
  }
  let semanticQueue = Promise.resolve();
  const previousScore = atlasScoreV3;

  async function loadModel() {
    if (extractor) return extractor;
    if (loading) return loading;

    loading = (async () => {
      const { pipeline, env } = await import(
        'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2'
      );

      env.allowLocalModels = false;
      env.useBrowserCache = true;

      extractor = await pipeline(
        'feature-extraction',
        MODEL,
        {
          dtype: 'q8',
          device: 'wasm'
        }
      );

      return extractor;
    })().catch(error => {
      loading = null;
      throw error;
    });

    return loading;
  }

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

  async function embed(text) {
    const model = await loadModel();

    const result = await model(text, {
      pooling: 'mean',
      normalize: true
    });

    return Float32Array.from(result.data);
  }

  function similarity(a, b) {
    let result = 0;

    for (let i = 0; i < a.length; i++) {
      result += a[i] * b[i];
    }

    return result;
  }

  async function semanticSearch(query, id) {
    window.atlasLoading?.(true);

    try {
      await loadModel();

      const vector = await embed('query: ' + query);
      const scores = new Map();

      for (const tool of [...tools]) {
        if (id !== requestId) return;

        const description = describeTool(tool);
        const key = tool.id + ':' + description;

        if (!embeddings.has(key)) {
          embeddings.set(
            key,
            await embed('passage: ' + description)
          );
          cacheDirty = true;
          if (embeddings.size > MAX_CACHE) embeddings.delete(embeddings.keys().next().value);
        }

        scores.set(
          tool.id,
          similarity(vector, embeddings.get(key))
        );
      }

      if (
        id !== requestId ||
        $('search').value.trim() !== query
      ) return;

      semanticScores = scores;
      render();

      console.log('Atlas semantic search ready');

    } catch (error) {
      console.warn(
        'Semantic search unavailable. V4 remains active.',
               error
      );
    } finally {
      persistEmbeddings();
      if (id === requestId) {
        window.atlasLoading?.(false);
      }
    }
  }
  atlasScoreV3 = function(tool, query) {
    const basic = previousScore(tool, query);

    if (!semanticScores.has(tool.id)) {
      return basic;
    }

    const semantic = semanticScores.get(tool.id);

    const bonus = Math.max(
      0,
      (semantic - 0.78) * 180
    );

    return basic + bonus;
  };

  const search = $('search');

  function updateSearch() {
    clearTimeout(timer);

    const id = ++requestId;
    window.atlasLoading?.(false);
    const query = search.value.trim();

    semanticScores = new Map();

    // Instant results using V4
    render();

    if (query.length < 3) return;

    // Semantic enhancement after typing stops
    timer = setTimeout(() => {
      semanticQueue = semanticQueue.catch(() => {}).then(() => {
        if (id === requestId) return semanticSearch(query, id);
      });
    }, 650);
  }

  search.oninput = updateSearch;

  function updatePlaceholder() {
    search.placeholder = ar
      ? 'وش تريد تنجز؟ صف احتياجك...'
      : 'What do you want to achieve?';
  }

  const originalLabels = labels;

  labels = function() {
    originalLabels();
    updatePlaceholder();
  };

  updatePlaceholder();

  console.log('Atlas Smart Search V5 activated');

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

