export const models = Object.freeze({
  e5: {
    id: 'Xenova/multilingual-e5-small', task: 'feature-extraction',
    source: 'https://huggingface.co/intfloat/multilingual-e5-small', license: 'MIT',
    bytes: 135392016, weights: ['onnx/model_quantized.onnx']
  },
  flan: {
    id: 'Xenova/flan-t5-small', task: 'text2text-generation',
    source: 'https://huggingface.co/google/flan-t5-small', license: 'Apache-2.0',
    bytes: 97524650, weights: ['onnx/decoder_model_merged_quantized.onnx', 'onnx/encoder_model_quantized.onnx']
  }
});

export const labTasks = Object.freeze({
  similarity: ['e5', 'تشابه نصين', 'Text similarity'],
  summary: ['e5', 'تلخيص استخراجي', 'Extractive summary'],
  translation: ['flan', 'ترجمة من الإنجليزية إلى الفرنسية', 'English to French translation'],
  sentiment: ['flan', 'تصنيف المشاعر بالإنجليزية', 'English sentiment classification'],
  generation: ['flan', 'توليد نص قصير بالإنجليزية', 'Short English text generation']
});

export function sentenceList(text) {
  return text.split(/(?<=[.!?؟])\s+|\n+/u).map(line => line.trim()).filter(Boolean).slice(0, 12);
}

export function cosine(a, b) {
  return Math.max(-1, Math.min(1, a.reduce((sum, value, i) => sum + value * b[i], 0)));
}

export function summarize(sentences, documentVector, vectors) {
  return sentences.map((sentence, i) => ({ sentence, i, value: cosine(documentVector, vectors[i]) }))
    .sort((a, b) => b.value - a.value || a.i - b.i)
    .slice(0, Math.min(2, Math.ceil(sentences.length / 3)))
    .sort((a, b) => a.i - b.i).map(row => row.sentence).join(' ');
}

export async function modelCache(model, clear = false) {
  if (!globalThis.caches || !(await caches.keys()).includes('transformers-cache')) return false;
  const cache = await caches.open('transformers-cache');
  const base = 'https://huggingface.co/' + model.id + '/resolve/';
  const entries = (await cache.keys()).filter(request => request.url.startsWith(base));
  if (clear) {
    await Promise.all(entries.map(request => cache.delete(request)));
    return false;
  }
  return model.weights.every(file => entries.some(request => request.url.endsWith('/' + file)));
}
