export const models = Object.freeze({
  e5: {
    id: 'Xenova/multilingual-e5-small', task: 'feature-extraction',
    source: 'https://huggingface.co/intfloat/multilingual-e5-small', license: 'MIT',
    bytes: 118308185, weights: ['onnx/model_quantized.onnx']
  },
  flan: {
    id: 'Xenova/flan-t5-small', task: 'text2text-generation',
    source: 'https://huggingface.co/google/flan-t5-small', license: 'Apache-2.0',
    bytes: 95098458, weights: ['onnx/decoder_model_merged_quantized.onnx', 'onnx/encoder_model_quantized.onnx']
  },
  resnet: {
    id: 'Xenova/resnet-18', task: 'image-classification',
    source: 'https://huggingface.co/microsoft/resnet-18', license: 'Apache-2.0',
    revision: '549a3007ab1a7a2a4d3af94c287ebbb27f8f65c5',
    bytes: 11770741, weights: ['onnx/model_quantized.onnx']
  },
  whisper: {
    id: 'Xenova/whisper-tiny.en', task: 'automatic-speech-recognition',
    source: 'https://huggingface.co/openai/whisper-tiny.en', license: 'Apache-2.0',
    revision: '79fb389fc764e7c395bd330e9531d9d32ada7049',
    bytes: 40852295, weights: ['onnx/decoder_model_merged_quantized.onnx', 'onnx/encoder_model_quantized.onnx']
  }
});

export const labTasks = Object.freeze({
  similarity: ['e5', 'تشابه نصين', 'Text similarity'],
  topic: ['e5', 'تصنيف الموضوع بفئات تختارها', 'Classify text with your own topics'],
  keywords: ['e5', 'استخراج الكلمات المفتاحية', 'Extract keywords'],
  summary: ['e5', 'تلخيص استخراجي', 'Extractive summary'],
  translation: ['flan', 'ترجمة من الإنجليزية إلى الفرنسية', 'English to French translation'],
  sentiment: ['flan', 'تصنيف المشاعر بالإنجليزية', 'English sentiment classification'],
  generation: ['flan', 'توليد نص قصير بالإنجليزية', 'Short English text generation'],
  image: ['resnet', 'تصنيف الصور', 'Image classification', 'image'],
  speech: ['whisper', 'تفريغ الكلام بالإنجليزية', 'English speech transcription', 'audio']
});

export const audioRate = 16000;
export const maxAudioSeconds = 30;

export async function localAudioSamples(file) {
  const decoder = new OfflineAudioContext(1, 1, audioRate);
  const audio = await decoder.decodeAudioData(await file.arrayBuffer());
  if (!audio.length || audio.length > maxAudioSeconds * audioRate) {
    throw new RangeError('Audio duration out of range');
  }
  if (audio.numberOfChannels === 1) return audio.getChannelData(0).slice();
  const mono = new Float32Array(audio.length);
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const samples = audio.getChannelData(channel);
    for (let i = 0; i < mono.length; i++) mono[i] += samples[i] / audio.numberOfChannels;
  }
  return mono;
}

const stopWords = new Set(('the and for with from this that these those have has will was were are into about their they its our your ' +
  'على الى إلى عن هذا هذه التي الذي تلك ذلك حيث كان كانت وقد وفي بين كما عند بعد قبل خلال غير وهو وهي لها فيها من').split(' '));

export function keywordCandidates(text) {
  const counts = new Map();
  for (const [word] of text.matchAll(/[\p{L}\p{M}]+/gu)) {
    const key = word.toLowerCase().normalize('NFC');
    if (key.length < 3 || key.length > 48 || stopWords.has(key)) continue;
    if (!counts.has(key)) counts.set(key, {word, count:0});
    counts.get(key).count++;
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 24).map(entry => entry.word);
}

export function topicLabels(text) {
  if (typeof text !== 'string' || text.length > 500) return [];
  const labels = [...new Set(text.split(/[,،\n]/u).map(part => part.trim()).filter(Boolean))];
  return labels.length >= 2 && labels.length <= 8 && labels.every(label => label.length <= 60) ? labels : [];
}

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
  const revision = model.revision ?? 'main';
  return model.weights.every(file => entries.some(request => request.url === base + revision + '/' + file));
}
