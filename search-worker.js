const MODEL = 'Xenova/multilingual-e5-small';
let extractor;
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
  extractor ??= import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js')
    .then(({ pipeline, env }) => {
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      env.backends.onnx.wasm.numThreads = 1;
      return pipeline('feature-extraction', MODEL, { dtype: 'q8', device: 'wasm', progress_callback: onProgress });
    })
    .catch(error => {
      extractor = null;
      throw error;
    });
  const model = await extractor;
  return (await model(inputs, { pooling: 'mean', normalize: true })).tolist();
}

async function rank({ id, query, catalog }) {
  if (id !== latest) return;
  postMessage({ id, stage: extractor ? 'ranking' : 'model' });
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
    embed(data.texts.map(text => 'query: ' + text), event => {
      if (event.status === 'progress' && event.total > 0) {
        postMessage({ progress: Math.round(event.loaded / event.total * 100), file: event.file });
      }
    }).then(([a,b]) => {
      postMessage({ similarity: Math.max(-1, Math.min(1, a.reduce((sum, n, i) => sum + n * b[i], 0))) });
    }).catch(() => postMessage({ failed: true }));
    return;
  }
  latest = data.id;
  if (!data.query) return;
  queue = queue.then(() => rank(data)).catch(() => postMessage({ id: data.id }));
};
