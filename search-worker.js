import { models, labTasks, cosine, sentenceList, summarize } from './atlas-models.js?v=11';

const pipelines = new Map();
let runtime;
function loadModel(key, progress) {
  if (!pipelines.has(key)) {
    runtime ??= import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js')
      .catch(error => { runtime = undefined; throw error; });
    pipelines.set(key, runtime.then(({ env, pipeline }) => {
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.backends.onnx.wasm.numThreads = 1;
      return pipeline(models[key].task, models[key].id, {
        dtype: 'q8', device: 'wasm', progress_callback: progress
      });
    }).catch(error => { pipelines.delete(key); throw error; }));
  }
  return pipelines.get(key);
}
let latest = 0;
let queue = Promise.resolve();
const embeddings = new Map();

const database = new Promise(resolve => {
  try {
    const request = indexedDB.open('atlas-e5-q8-v2', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('catalog');
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => resolve(null);
  } catch {
    resolve(null);
  }
});

async function embed(inputs, onProgress) {
  const model = await loadModel('e5', onProgress);
  return (await model(inputs, { pooling: 'mean', normalize: true })).tolist();
}

async function lab(data) {
  const operation = data.operation ?? 'similarity';
  if (!Object.hasOwn(labTasks, operation) || !Array.isArray(data.texts)) throw new Error('Invalid lab task');
  const [first, second] = data.texts.map(value => typeof value === 'string' ? value.trim().slice(0, 1000) : '');
  if (!first || (operation === 'similarity' && !second)) throw new Error('Missing texts');
  const progress = event => {
    if (event.status === 'progress' && event.total > 0) {
      postMessage({ progress: Math.min(100, Math.round(event.loaded / event.total * 100)), file: event.file });
    }
  };
  if (operation === 'similarity') {
    const [a,b] = await embed([first, second].map(text => 'query: ' + text), progress);
    return { similarity: cosine(a,b) };
  }
  if (operation === 'summary') {
    const sentences = sentenceList(first);
    if (sentences.length < 2) return { needsSentences: true };
    const [doc, ...vectors] = await embed(['query: ' + first, ...sentences.map(text => 'passage: ' + text)], progress);
    return { text: summarize(sentences, doc, vectors) };
  }
  const prompt = operation === 'translation' ? 'Translate English to French: ' + first :
    operation === 'sentiment' ? 'Is the sentiment of this sentence positive or negative? ' + first : first;
  const model = await loadModel('flan', progress);
  const [result] = await model(prompt, { max_new_tokens: 96, do_sample: false });
  const value = result.generated_text.trim();
  if (operation === 'sentiment') return { label: /^(positive|negative)[.!]?$/i.exec(value)?.[1].toLowerCase() ?? null };
  return { text: value };
}

async function rank({ id, query, catalog }) {
  if (id !== latest) return;
  postMessage({ id, stage: pipelines.has('e5') ? 'ranking' : 'model' });
  const db = await database;
  const catalogKey = JSON.stringify(catalog);
  if (!embeddings.size && db) {
    const saved = await new Promise(resolve => {
      const request = db.transaction('catalog').objectStore('catalog').get('vectors');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    }).catch(() => null);
    if (saved?.key === catalogKey) {
      for (const [description, vector] of saved.entries) embeddings.set(description, vector);
    }
  }
  if (id !== latest) return;
  const missing = [...new Set(catalog.map(([, description]) => description))]
    .filter(description => !embeddings.has(description));
  for (let i = 0; i < missing.length; i += 8) {
    if (id !== latest) return;
    const batch = missing.slice(i, i + 8);
    const vectors = await embed(batch.map(description => 'passage: ' + description));
    if (i === 0 && id === latest) postMessage({ id, stage: 'ranking' });
    batch.forEach((description, index) => embeddings.set(description, vectors[index]));
    if (embeddings.size > 400) {
      const current = new Set(catalog.map(([, description]) => description));
      for (const key of embeddings.keys()) if (!current.has(key)) embeddings.delete(key);
    }
  }
  if (missing.length && db) {
    await new Promise(resolve => {
      const transaction = db.transaction('catalog', 'readwrite');
      transaction.oncomplete = transaction.onabort = transaction.onerror = () => resolve();
      transaction.objectStore('catalog').put({
        key: catalogKey,
        entries: catalog.map(([, description]) => [description, embeddings.get(description)])
      }, 'vectors');
    }).catch(() => { /* The memory cache still serves this session. */ });
  }
  if (id !== latest) return;
  const [vector] = await embed(['query: ' + query]);
  if (id !== latest) return;
  const scores = catalog.map(([tool, description]) => [
    tool,
    embeddings.get(description).reduce((sum, value, index) => sum + value * vector[index], 0)
  ]);
  postMessage({ id, scores });
}

self.onmessage = ({ data }) => {
  if (data.lab === true) {
    queue = queue.then(() => lab(data)).then(post => postMessage(post)).catch(() => postMessage({ failed: true }));
    return;
  }
  latest = data.id;
  if (!data.query) return;
  queue = queue.then(() => rank(data)).catch(() => postMessage({ id: data.id }));
};
