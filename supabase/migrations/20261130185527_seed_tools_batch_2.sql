/*
# Seed tools table with initial directory data (Batch 2 of 3)

Populates the tools table with tools 41-80 from tools.json.
Uses ON CONFLICT (id) DO UPDATE for idempotency — safe to re-run.
*/

INSERT INTO tools (id, name, url, category, category_ar, focus, description_ar, pricing) VALUES
('opusclip', 'OpusClip', 'https://opus.pro', 'Video', 'الفيديو', 'Short clips', 'يحوّل الفيديوهات الطويلة إلى مقاطع قصيرة جاهزة للنشر على منصات التواصل.', 'unknown'),
('invideo', 'InVideo', 'https://invideo.io', 'Video', 'الفيديو', 'Script to video', 'ينتج فيديو من نص أو فكرة تلقائياً مع مشاهد وتعليق صوتي.', 'unknown'),
('fliki', 'Fliki', 'https://fliki.ai', 'Video', 'الفيديو', 'Narrated videos', 'يحوّل النصوص والمقالات إلى فيديوهات بتعليق صوتي واقعي.', 'unknown'),
('cursor', 'Cursor', 'https://cursor.com', 'Code', 'البرمجة', 'Code editing', 'محرر أكواد مبني حول الذكاء الاصطناعي، يتيح الدردشة مع مشروعك وتعديل الملفات.', 'unknown'),
('github-copilot', 'GitHub Copilot', 'https://github.com/features/copilot', 'Code', 'البرمجة', 'Code suggestions', 'مساعد برمجة من GitHub يقترح الأكواد داخل المحرر ويجيب عن أسئلة البرمجة.', 'unknown'),
('windsurf', 'Windsurf', 'https://windsurf.com', 'Code', 'البرمجة', 'IDE assistance', 'بيئة تطوير مدعومة بالذكاء الاصطناعي مع وكيل برمجي يساعد في تعديل المشاريع.', 'unknown'),
('replit', 'Replit', 'https://replit.com', 'Code', 'البرمجة', 'Browser development', 'بيئة برمجة داخل المتصفح مع مساعد ذكي لبناء التطبيقات ونشرها بسرعة.', 'unknown'),
('tabnine', 'Tabnine', 'https://tabnine.com', 'Code', 'البرمجة', 'Code completion', 'مساعد لإكمال الأكواد داخل المحرر، يركّز على الخصوصية ويوفر خيارات للمؤسسات.', 'unknown'),
('continue', 'Continue', 'https://continue.dev', 'Code', 'البرمجة', 'IDE integration', 'إضافة مفتوحة المصدر للمحررات تربط نماذج الذكاء الاصطناعي بمشروعك البرمجي.', 'unknown'),
('aider', 'Aider', 'https://aider.chat', 'Code', 'البرمجة', 'Terminal coding', 'أداة مفتوحة المصدر تعمل من الطرفية لتعديل الكود بالتعاون مع نموذج ذكاء اصطناعي، وتحفظ التعديلات في git.', 'unknown'),
('sourcegraph', 'Sourcegraph', 'https://sourcegraph.com', 'Code', 'البرمجة', 'Code search', 'منصة للبحث في قواعد الأكواد الكبيرة وفهمها وتتبع التغييرات فيها، مع مساعدات ذكاء اصطناعي.', 'unknown'),
('v0', 'v0', 'https://v0.dev', 'Code', 'البرمجة', 'UI prototypes', 'أداة من Vercel تولّد واجهات مواقع (React) من وصف نصي.', 'unknown'),
('bolt', 'Bolt', 'https://bolt.new', 'Code', 'البرمجة', 'Web prototypes', 'يبني تطبيقات ويب من وصف نصي داخل المتصفح ويشغّلها فوراً.', 'unknown'),
('lovable', 'Lovable', 'https://lovable.dev', 'Code', 'البرمجة', 'App prototypes', 'يحوّل فكرتك إلى تطبيق ويب عبر المحادثة، دون الحاجة إلى خبرة برمجية كبيرة.', 'unknown'),
('coderabbit', 'CodeRabbit', 'https://coderabbit.ai', 'Code', 'البرمجة', 'Code review', 'مراجع أكواد آلي يعلّق على طلبات الدمج (Pull Requests) ويقترح تحسينات.', 'unknown'),
('grammarly', 'Grammarly', 'https://grammarly.com', 'Writing', 'الكتابة', 'Grammar', 'مدقق للكتابة يصحح القواعد والإملاء ويحسّن الأسلوب، ويعمل بشكل أساسي مع الإنجليزية.', 'unknown'),
('quillbot', 'QuillBot', 'https://quillbot.com', 'Writing', 'الكتابة', 'Paraphrasing', 'أداة لإعادة صياغة النصوص وتلخيصها وتدقيقها لغوياً.', 'unknown'),
('wordtune', 'Wordtune', 'https://wordtune.com', 'Writing', 'الكتابة', 'Rewriting', 'يعيد صياغة الجمل ويقترح بدائل لتحسين الأسلوب والوضوح.', 'unknown'),
('jasper', 'Jasper', 'https://jasper.ai', 'Writing', 'الكتابة', 'Marketing copy', 'منصة كتابة تسويقية للشركات مع قوالب ودعم لنبرة العلامة التجارية.', 'unknown'),
('copy-ai', 'Copy.ai', 'https://copy.ai', 'Writing', 'الكتابة', 'Business copy', 'يولّد نصوصاً تسويقية ويساعد في أتمتة مهام المحتوى والمبيعات للفرق.', 'unknown'),
('writesonic', 'Writesonic', 'https://writesonic.com', 'Writing', 'الكتابة', 'Content drafts', 'منصة لكتابة المقالات والإعلانات والمحتوى التسويقي، مع أدوات لتحسين الظهور في محركات البحث.', 'unknown'),
('sudowrite', 'Sudowrite', 'https://sudowrite.com', 'Writing', 'الكتابة', 'Creative writing', 'أداة كتابة إبداعية للروائيين تساعد في تطوير القصور والمشاهد والأفكار.', 'unknown'),
('languagetool', 'LanguageTool', 'https://languagetool.org', 'Writing', 'الكتابة', 'Proofreading', 'مدقق إملائي ونحوي يدعم عشرات اللغات، ومنها العربية.', 'unknown'),
('prowritingaid', 'ProWritingAid', 'https://prowritingaid.com', 'Writing', 'الكتابة', 'Editing', 'محرر ومدقق للكتابة يقدم تقارير مفصلة عن الأسلوب والبنية، مفيد للكتّاب.', 'unknown'),
('rytr', 'Rytr', 'https://rytr.me', 'Writing', 'الكتابة', 'Short drafts', 'أداة لكتابة مسودات قصيرة مثل المنشورات والإعلانات والرسائل بسرعة.', 'unknown'),
('elevenlabs', 'ElevenLabs', 'https://elevenlabs.io', 'Audio', 'الصوت', 'Voice synthesis', 'تحويل النص إلى كلام بأصوات واقعية، مع استنساخ الأصوات والدبلجة.', 'unknown'),
('murf', 'Murf', 'https://murf.ai', 'Audio', 'الصوت', 'Narration', 'استوديو تعليق صوتي يحوّل النص إلى كلام بأصوات متعددة للعروض والفيديوهات.', 'unknown'),
('speechify', 'Speechify', 'https://speechify.com', 'Audio', 'الصوت', 'Reading aloud', 'تطبيق يقرأ لك النصوص والمستندات بصوت عالٍ، مفيد للدراسة وتوفير وقت القراءة.', 'unknown'),
('auphonic', 'Auphonic', 'https://auphonic.com', 'Audio', 'الصوت', 'Audio cleanup', 'يحسّن جودة التسجيلات الصوتية تلقائياً: ضبط مستوى الصوت وتقليل الضجيج، مفيد للبودكاست.', 'unknown'),
('krisp', 'Krisp', 'https://krisp.ai', 'Audio', 'الصوت', 'Noise reduction', 'يزيل ضجيج الخلفية والصدى من المكالمات والاجتماعات، ويفرّغ الاجتماعات نصياً.', 'unknown'),
('adobe-podcast', 'Adobe Podcast', 'https://podcast.adobe.com', 'Audio', 'الصوت', 'Speech enhancement', 'أدوات من Adobe لتحسين الصوت البشري وإزالة الضجيج وجعل التسجيلات أوضح.', 'unknown'),
('suno', 'Suno', 'https://suno.com', 'Audio', 'الصوت', 'Music generation', 'يولّد أغاني كاملة بكلمات وموسيقى من وصف نصي.', 'unknown'),
('udio', 'Udio', 'https://udio.com', 'Audio', 'الصوت', 'Music generation', 'يولّد موسيقى وأغاني من وصف نصي مع خيارات للأنماط والتعديل.', 'unknown'),
('soundraw', 'Soundraw', 'https://soundraw.io', 'Audio', 'الصوت', 'Background music', 'يولّد موسيقى خلفية قابلة للتخصيص في المدة والمزاج، مناسبة للفيديوهات والمشاريع.', 'unknown'),
('canva', 'Canva', 'https://canva.com', 'Design', 'التصميم', 'Graphic design', 'منصة تصميم سهلة بالسحب والإفلات للعروض والمنشورات والشعارات، مع أدوات ذكاء اصطناعي.', 'unknown'),
('gamma', 'Gamma', 'https://gamma.app', 'Design', 'التصميم', 'Presentations', 'ينشئ عروضاً تقديمية ومستندات وصفحات ويب من وصف نصي بسرعة.', 'unknown'),
('beautiful-ai', 'Beautiful.ai', 'https://beautiful.ai', 'Design', 'التصميم', 'Slide layouts', 'أداة عروض تقديمية تنسّق الشرائح تلقائياً بحسب قوالب ذكية.', 'unknown'),
('pitch', 'Pitch', 'https://pitch.com', 'Design', 'التصميم', 'Presentations', 'أداة عروض تقديمية تعاونية للفرق، مع قوالب ومزايا ذكاء اصطناعي.', 'unknown'),
('slidesai', 'SlidesAI', 'https://slidesai.io', 'Design', 'التصميم', 'Slide drafts', 'يحوّل النصوص إلى مسودات شرائح عروض تقديمية جاهزة للتحرير.', 'unknown'),
('figma', 'Figma', 'https://figma.com', 'Design', 'التصميم', 'Interface design', 'أداة لتصميم الواجهات والتعاون على التصاميم عبر المتصفح، مع مزايا ذكاء اصطناعي.', 'unknown')
ON CONFLICT (id) DO UPDATE SET
  name=EXCLUDED.name, url=EXCLUDED.url, category=EXCLUDED.category,
  category_ar=EXCLUDED.category_ar, focus=EXCLUDED.focus,
  description_ar=EXCLUDED.description_ar, pricing=EXCLUDED.pricing;
