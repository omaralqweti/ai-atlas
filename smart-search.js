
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
    try {
      await loadModel();

      if (id !== requestId) return;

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
    const query = search.value.trim();

    semanticScores = new Map();

    // Instant results using V4
    render();

    if (query.length < 3) return;

    // Semantic enhancement after typing stops
    timer = setTimeout(() => {
      semanticSearch(query, id);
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

