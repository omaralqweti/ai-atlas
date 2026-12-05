'use strict';

const atlasSemanticLanguage = (() => {
  const vocabulary = {
    Images: 'image generation, illustrations, photo editing | توليد صور بالذكاء الاصطناعي، رسم وتعديل الصور',
    Video: 'video editing, generate video from an image, animate a still image | صناعة فيديو من صورة ثابتة، مونتاج وتحريك الصور',
    Audio: 'speech synthesis, voiceover, audio transcription, audio cleanup | تحويل النص لصوت، تعليق صوتي، تفريغ تسجيل، إزالة ضوضاء',
    Code: 'software development, debugging, coding assistant | برمجة وتصحيح أخطاء وتطوير مواقع',
    Research: 'academic papers, citations, literature review | أبحاث علمية ومراجع وأوراق أكاديمية',
    Design: 'slides, graphic design, presentations | تصميم عروض تقديمية وشرائح وتصميم رسومي',
    Writing: 'editing, proofreading, drafting and rewriting | كتابة وصياغة وإعادة صياغة وتدقيق',
    Productivity: 'task and project management, team meetings, productivity | إدارة المشاريع وتنظيم المهام واجتماعات الفريق',
    Learning: 'studying, flashcards, exercises, language learning | مذاكرة وبطاقات مراجعة وأسئلة تدريب وتعلم لغات',
    Data: 'spreadsheets, visualization, data analysis | تحليل البيانات والجداول والرسوم البيانية',
    Chat: 'document summaries, general assistant, question answering | تلخيص مستندات ومساعد محادثة والإجابة على الأسئلة'
  };
  const dialect = new Map(Object.entries({
    أبغي:'أريد', ابغي:'أريد', أبغى:'أريد', ابغى:'أريد', أبي:'أريد', ابي:'أريد', ودي:'أريد', باغي:'أريد',
    أسوي:'أعمل', اسوي:'أعمل', فديو:'فيديو', فلم:'فيديو', صوره:'صورة', ببلاش:'مجانًا',
    حق:'لأجل', سلايدات:'شرائح', برزنتيشن:'عرض تقديمي', اذاكر:'أراجع', أذاكر:'أراجع'
  }));
  return {
    passage: (description, category) => [description, vocabulary[category]].filter(Boolean).join(' | '),
    query: value => value.replace(/[\p{L}\p{M}]+/gu, word => dialect.get(word) || word)
  };
})();

if (typeof module === 'object') module.exports = atlasSemanticLanguage;
