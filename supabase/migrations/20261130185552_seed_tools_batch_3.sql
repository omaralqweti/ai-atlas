/*
# Seed tools table with initial directory data (Batch 3 of 3)

Populates the tools table with tools 81-118 from tools.json.
Uses ON CONFLICT (id) DO UPDATE for idempotency — safe to re-run.
*/

INSERT INTO tools (id, name, url, category, category_ar, focus, description_ar, pricing) VALUES
('uizard', 'Uizard', 'https://uizard.io', 'Design', 'التصميم', 'UI mockups', 'ينتج نماذج أولية لواجهات التطبيقات والمواقع من وصف نصي أو رسم يدوي.', 'unknown'),
('framer', 'Framer', 'https://framer.com', 'Design', 'التصميم', 'Web design', 'أداة لتصميم المواقع ونشرها بصرياً، مع مزايا ذكاء اصطناعي لإنشاء الصفحات.', 'unknown'),
('relume', 'Relume', 'https://relume.io', 'Design', 'التصميم', 'Site planning', 'يخطط هيكل المواقع (خريطة الموقع والمخططات الأولية) بالذكاء الاصطناعي، ويصدّرها لأدوات مثل Figma وWebflow.', 'unknown'),
('looka', 'Looka', 'https://looka.com', 'Design', 'التصميم', 'Logo concepts', 'يولّد أفكاراً لشعارات وهوية بصرية بحسب اسم نشاطك واختياراتك.', 'unknown'),
('notion-ai', 'Notion AI', 'https://notion.so', 'Productivity', 'الإنتاجية', 'Workspace writing', 'مساعد ذكاء اصطناعي داخل Notion للكتابة والتلخيص والبحث في مساحة عملك.', 'unknown'),
('clickup', 'ClickUp', 'https://clickup.com', 'Productivity', 'الإنتاجية', 'Task management', 'منصة شاملة لإدارة المهام والمشاريع، مع مساعد ذكاء اصطناعي.', 'unknown'),
('asana', 'Asana', 'https://asana.com', 'Productivity', 'الإنتاجية', 'Project workflows', 'أداة لإدارة المشاريع وسير العمل في الفرق، مع مزايا ذكاء اصطناعي.', 'unknown'),
('monday', 'Monday', 'https://monday.com', 'Productivity', 'الإنتاجية', 'Work management', 'منصة بصرية لإدارة العمل والمشاريع، مع مزايا ذكاء اصطناعي.', 'unknown'),
('zapier', 'Zapier', 'https://zapier.com', 'Productivity', 'الإنتاجية', 'Automation', 'يربط بين آلاف التطبيقات لأتمتة المهام المتكررة دون برمجة.', 'unknown'),
('make', 'Make', 'https://make.com', 'Productivity', 'الإنتاجية', 'Workflow automation', 'منصة أتمتة مرئية تربط التطبيقات وتبني سيناريوهات عمل متقدمة.', 'unknown'),
('otter', 'Otter', 'https://otter.ai', 'Productivity', 'الإنتاجية', 'Meeting notes', 'يسجّل الاجتماعات ويفرّغها نصياً ويلخصها.', 'unknown'),
('fireflies', 'Fireflies', 'https://fireflies.ai', 'Productivity', 'الإنتاجية', 'Meeting summaries', 'يسجّل اجتماعات الفيديو ويفرّغها ويلخصها ويتيح البحث فيها.', 'unknown'),
('fathom', 'Fathom', 'https://fathom.video', 'Productivity', 'الإنتاجية', 'Meeting notes', 'مساعد لتسجيل اجتماعات الفيديو وتلخيصها واستخراج النقاط المهمة منها.', 'unknown'),
('tactiq', 'Tactiq', 'https://tactiq.io', 'Productivity', 'الإنتاجية', 'Transcripts', 'إضافة للمتصفح تفرّغ اجتماعات Google Meet وZoom وTeams نصياً وتلخصها.', 'unknown'),
('mem', 'Mem', 'https://mem.ai', 'Productivity', 'الإنتاجية', 'Knowledge notes', 'تطبيق ملاحظات يرتّب أفكارك ويساعدك على استرجاعها بالذكاء الاصطناعي.', 'unknown'),
('taskade', 'Taskade', 'https://taskade.com', 'Productivity', 'الإنتاجية', 'Task planning', 'مساحة عمل للمهام والملاحظات والخرائط الذهنية، مع وكلاء ذكاء اصطناعي.', 'unknown'),
('khan-academy', 'Khan Academy', 'https://khanacademy.org', 'Learning', 'التعليم', 'Guided learning', 'منصة تعليمية مجانية بدروس وتمارين في مواد كثيرة، مع مساعد تعليمي بالذكاء الاصطناعي اسمه Khanmigo.', 'unknown'),
('quizlet', 'Quizlet', 'https://quizlet.com', 'Learning', 'التعليم', 'Flashcards', 'بطاقات تعليمية واختبارات للمراجعة والحفظ، مع أدوات مذاكرة ذكية.', 'unknown'),
('photomath', 'Photomath', 'https://photomath.com', 'Learning', 'التعليم', 'Math explanations', 'يحل مسائل الرياضيات عبر تصويرها ويشرح خطوات الحل.', 'unknown'),
('socratic', 'Socratic', 'https://socratic.org', 'Learning', 'التعليم', 'Study support', 'تطبيق من Google يساعد طلاب المدارس على فهم الواجبات بشروحات ومصادر.', 'unknown'),
('duolingo', 'Duolingo', 'https://duolingo.com', 'Learning', 'التعليم', 'Language practice', 'تطبيق لتعلم اللغات بتمارين قصيرة وتحديات يومية.', 'unknown'),
('deepl', 'DeepL', 'https://deepl.com', 'Learning', 'التعليم', 'Translation', 'مترجم يشتهر بجودة صياغة الترجمة، ويدعم عدداً كبيراً من اللغات.', 'unknown'),
('google-translate', 'Google Translate', 'https://translate.google.com', 'Learning', 'التعليم', 'Translation', 'مترجم من Google للنصوص والمواقع والمحادثات والصور بعدد كبير من اللغات.', 'unknown'),
('mathway', 'Mathway', 'https://mathway.com', 'Learning', 'التعليم', 'Math practice', 'يحل مسائل الرياضيات ويعرض خطوات الحل.', 'unknown'),
('brisk-teaching', 'Brisk Teaching', 'https://briskteaching.com', 'Learning', 'التعليم', 'Teaching support', 'إضافة للمعلمين تساعد في إعداد الدروس والتقييم والتغذية الراجعة داخل أدوات مثل Google Docs.', 'unknown'),
('magicschool', 'MagicSchool', 'https://magicschool.ai', 'Learning', 'التعليم', 'Lesson planning', 'منصة تساعد المعلمين في تخطيط الدروس وإعداد الاختبارات والأنشطة.', 'unknown'),
('diffit', 'Diffit', 'https://diffit.me', 'Learning', 'التعليم', 'Learning materials', 'ينشئ مواد تعليمية مكيّفة لمستويات القراءة المختلفة من نص أو موضوع.', 'unknown'),
('explainpaper', 'Explainpaper', 'https://explainpaper.com', 'Learning', 'التعليم', 'Paper explanations', 'يشرح مقاطع الأوراق العلمية المعقدة بلغة أبسط.', 'unknown'),
('julius-ai', 'Julius AI', 'https://julius.ai', 'Data', 'البيانات', 'Data exploration', 'يحلل البيانات ويرسم المخططات عبر الدردشة بعد رفع ملفات Excel أو CSV.', 'unknown'),
('rows', 'Rows', 'https://rows.com', 'Data', 'البيانات', 'Spreadsheets', 'جدول بيانات حديث يتكامل مع مصادر البيانات ويضيف تحليلاً بالذكاء الاصطناعي.', 'unknown'),
('akkio', 'Akkio', 'https://akkio.com', 'Data', 'البيانات', 'Analytics', 'منصة تحليلات وتنبؤات للأعمال دون الحاجة إلى برمجة.', 'unknown'),
('datarobot', 'DataRobot', 'https://datarobot.com', 'Data', 'البيانات', 'Predictive analytics', 'منصة مؤسسية لبناء نماذج التعلم الآلي ونشرها وإدارتها.', 'unknown'),
('obviously-ai', 'Obviously AI', 'https://obviously.ai', 'Data', 'البيانات', 'Predictive modeling', 'يبني نماذج تنبؤية من بياناتك دون كتابة كود.', 'unknown'),
('tableau', 'Tableau', 'https://tableau.com', 'Data', 'البيانات', 'Visual analytics', 'أداة لعرض البيانات ولوحات المتابعة التفاعلية، تُستخدم كثيراً في المؤسسات.', 'unknown'),
('power-bi', 'Power BI', 'https://powerbi.microsoft.com', 'Data', 'البيانات', 'Business analytics', 'أداة من Microsoft لتحليل البيانات وبناء التقارير ولوحات المتابعة.', 'unknown'),
('hex', 'Hex', 'https://hex.tech', 'Data', 'البيانات', 'Data notebooks', 'مساحة عمل تعاونية لدفاتر البيانات (SQL وPython) مع لوحات ومساعد ذكي.', 'unknown'),
('dataiku', 'Dataiku', 'https://dataiku.com', 'Data', 'البيانات', 'Data workflows', 'منصة مؤسسية لبناء مشاريع البيانات والتعلم الآلي بتعاون الفرق.', 'unknown'),
('h2o-ai', 'H2O.ai', 'https://h2o.ai', 'Data', 'البيانات', 'Machine learning', 'منصة تعلم آلي ونماذج ذكاء اصطناعي، منها مكتبات مفتوحة المصدر.', 'unknown')
ON CONFLICT (id) DO UPDATE SET
  name=EXCLUDED.name, url=EXCLUDED.url, category=EXCLUDED.category,
  category_ar=EXCLUDED.category_ar, focus=EXCLUDED.focus,
  description_ar=EXCLUDED.description_ar, pricing=EXCLUDED.pricing;
