/*
# Seed tools table with initial directory data (Batch 1 of 3)

Populates the tools table with the first 40 AI tools from tools.json.
Uses ON CONFLICT (id) DO UPDATE for idempotency — safe to re-run.
*/

INSERT INTO tools (id, name, url, category, category_ar, focus, description_ar, pricing) VALUES
('chatgpt', 'ChatGPT', 'https://chatgpt.com', 'Chat', 'المحادثة', 'General assistance', 'مساعد محادثة من OpenAI للكتابة والتلخيص والبرمجة والإجابة عن الأسئلة، ويتعامل مع الملفات والصور حسب الخطة.', 'unknown'),
('claude', 'Claude', 'https://claude.ai', 'Chat', 'المحادثة', 'Long documents', 'مساعد ذكاء اصطناعي من Anthropic معروف بتعامله مع المستندات الطويلة، ويساعد في الكتابة والتحليل والبرمجة.', 'unknown'),
('gemini', 'Gemini', 'https://gemini.google.com', 'Chat', 'المحادثة', 'Multimodal assistance', 'مساعد ذكاء اصطناعي من Google يتعامل مع النصوص والصور والملفات، ويرتبط بخدمات Google المختلفة.', 'unknown'),
('microsoft-copilot', 'Microsoft Copilot', 'https://copilot.microsoft.com', 'Chat', 'المحادثة', 'Everyday assistance', 'مساعد من Microsoft للمحادثة والبحث والكتابة، ويرتبط بويندوز وتطبيقات Microsoft.', 'unknown'),
('le-chat', 'Le Chat', 'https://chat.mistral.ai', 'Chat', 'المحادثة', 'General assistance', 'مساعد محادثة من شركة Mistral AI الفرنسية للأسئلة والكتابة والبرمجة.', 'unknown'),
('poe', 'Poe', 'https://poe.com', 'Chat', 'المحادثة', 'Multiple models', 'منصة من Quora تجمع عدة نماذج وروبوتات ذكاء اصطناعي في مكان واحد لتجربتها ومقارنتها.', 'unknown'),
('deepseek', 'DeepSeek', 'https://chat.deepseek.com', 'Chat', 'المحادثة', 'Reasoning', 'مساعد من شركة DeepSeek الصينية، معروف بقدراته في الاستدلال وحل المسائل والبرمجة.', 'unknown'),
('qwen', 'Qwen', 'https://chat.qwen.ai', 'Chat', 'المحادثة', 'Multilingual assistance', 'مساعد ذكاء اصطناعي من Alibaba يدعم عدة لغات، وتتوفر عدة نماذج من عائلته بأوزان مفتوحة.', 'unknown'),
('huggingchat', 'HuggingChat', 'https://huggingface.co/chat', 'Chat', 'المحادثة', 'Open models', 'واجهة محادثة من Hugging Face تتيح تجربة نماذج مفتوحة المصدر دون إعداد تقني.', 'unknown'),
('you-com', 'You.com', 'https://you.com', 'Chat', 'المحادثة', 'Research assistance', 'محرك بحث ومساعد ذكي يجمع نتائج الويب مع إجابات محادثية.', 'unknown'),
('perplexity', 'Perplexity', 'https://perplexity.ai', 'Research', 'البحث', 'Source discovery', 'محرك إجابات يبحث في الويب ويقدم ردوداً مختصرة مع عرض المصادر التي اعتمد عليها.', 'unknown'),
('elicit', 'Elicit', 'https://elicit.com', 'Research', 'البحث', 'Literature review', 'مساعد بحثي يساعد في العثور على الأوراق العلمية وتلخيصها واستخراج المعلومات منها للمراجعات الأدبية.', 'unknown'),
('consensus', 'Consensus', 'https://consensus.app', 'Research', 'البحث', 'Scientific questions', 'محرك بحث أكاديمي يجيب عن الأسئلة العلمية اعتماداً على نتائج الأبحاث المنشورة.', 'unknown'),
('scite', 'Scite', 'https://scite.ai', 'Research', 'البحث', 'Citation context', 'يبيّن كيف استشهدت الأبحاث الأخرى بالورقة العلمية: بالتأييد أو التعارض أو مجرد الذكر.', 'unknown'),
('researchrabbit', 'ResearchRabbit', 'https://researchrabbit.ai', 'Research', 'البحث', 'Paper discovery', 'أداة لاكتشاف الأوراق العلمية المرتبطة وبناء مجموعات قراءة وخرائط تربط الأبحاث والمؤلفين.', 'unknown'),
('connected-papers', 'Connected Papers', 'https://connectedpapers.com', 'Research', 'البحث', 'Paper relationships', 'يرسم خريطة بصرية للأوراق العلمية المرتبطة بورقة معينة لمساعدتك على اكتشاف الأبحاث القريبة منها.', 'unknown'),
('semantic-scholar', 'Semantic Scholar', 'https://semanticscholar.org', 'Research', 'البحث', 'Academic search', 'محرك بحث أكاديمي من معهد Allen للذكاء الاصطناعي يعرض ملخصات قصيرة للأوراق العلمية.', 'unknown'),
('scispace', 'SciSpace', 'https://scispace.com', 'Research', 'البحث', 'Paper explanation', 'يساعد على قراءة الأوراق العلمية وشرح مقاطعها والبحث في الأدبيات العلمية.', 'unknown'),
('notebooklm', 'NotebookLM', 'https://notebooklm.google.com', 'Research', 'البحث', 'Source-based notes', 'أداة من Google تبني ملخصات وملاحظات وأسئلة وأجوبة من المصادر التي ترفعها أنت.', 'unknown'),
('wolfram-alpha', 'Wolfram Alpha', 'https://wolframalpha.com', 'Research', 'البحث', 'Computational answers', 'محرك معرفة حسابي يحل المسائل الرياضية والعلمية ويعرض حسابات وبيانات منظمة.', 'unknown'),
('midjourney', 'Midjourney', 'https://midjourney.com', 'Images', 'الصور', 'Artistic imagery', 'مولّد صور بالذكاء الاصطناعي معروف بأسلوبه الفني، ينشئ الصور من وصف نصي.', 'unknown'),
('adobe-firefly', 'Adobe Firefly', 'https://firefly.adobe.com', 'Images', 'الصور', 'Creative imagery', 'أدوات توليد الصور وتعديلها من Adobe، وتتكامل مع تطبيقات Adobe الإبداعية.', 'unknown'),
('ideogram', 'Ideogram', 'https://ideogram.ai', 'Images', 'الصور', 'Text in images', 'مولّد صور يتميز بقدرته على كتابة نصوص واضحة داخل الصور مثل الملصقات والشعارات.', 'unknown'),
('leonardo-ai', 'Leonardo AI', 'https://leonardo.ai', 'Images', 'الصور', 'Visual assets', 'منصة لتوليد الصور والأصول البصرية، تُستخدم كثيراً في التصميم وتطوير الألعاب.', 'unknown'),
('recraft', 'Recraft', 'https://recraft.ai', 'Images', 'الصور', 'Vector design', 'مولّد صور وتصاميم يدعم إنشاء رسوم متجهة وتصاميم بأسلوب موحّد.', 'unknown'),
('krea', 'Krea', 'https://krea.ai', 'Images', 'الصور', 'Visual exploration', 'أداة لتوليد الصور وتحسينها ورفع دقتها، مع إمكانية التوليد الفوري أثناء الرسم.', 'unknown'),
('playground', 'Playground', 'https://playground.com', 'Images', 'الصور', 'Design assets', 'منصة لتوليد الصور وتعديلها وتصميم الأفكار البصرية بواجهة شبيهة بلوحة التصميم.', 'unknown'),
('freepik', 'Freepik', 'https://freepik.com', 'Images', 'الصور', 'Creative assets', 'منصة أصول بصرية من صور وأيقونات وقوالب، مع أدوات توليد صور وفيديو بالذكاء الاصطناعي.', 'unknown'),
('nightcafe', 'NightCafe', 'https://nightcafe.studio', 'Images', 'الصور', 'Digital art', 'منصة لتوليد الفن الرقمي بعدة نماذج، مع مجتمع لمشاركة الأعمال.', 'unknown'),
('clipdrop', 'Clipdrop', 'https://clipdrop.co', 'Images', 'الصور', 'Image editing', 'أدوات سريعة لتعديل الصور بالذكاء الاصطناعي مثل إزالة الخلفية والعناصر ورفع الدقة.', 'unknown'),
('photoroom', 'Photoroom', 'https://photoroom.com', 'Images', 'الصور', 'Product photos', 'تطبيق لتحرير صور المنتجات: إزالة الخلفية وإنشاء خلفيات ومشاهد مناسبة للمتاجر.', 'unknown'),
('runway', 'Runway', 'https://runwayml.com', 'Video', 'الفيديو', 'Video generation', 'منصة لتوليد الفيديو وتحريره بالذكاء الاصطناعي، تُستخدم في المحتوى الإبداعي والأفلام القصيرة.', 'unknown'),
('pika', 'Pika', 'https://pika.art', 'Video', 'الفيديو', 'Short clips', 'أداة لتوليد مقاطع فيديو قصيرة من النص أو الصور مع مؤثرات إبداعية.', 'unknown'),
('luma', 'Luma', 'https://lumalabs.ai', 'Video', 'الفيديو', 'Motion generation', 'أدوات من Luma لتوليد الفيديو والصور من النصوص والصور المرجعية.', 'unknown'),
('kling', 'Kling', 'https://klingai.com', 'Video', 'الفيديو', 'Video generation', 'مولّد فيديو من شركة Kuaishou يحوّل النصوص أو الصور إلى مقاطع.', 'unknown'),
('synthesia', 'Synthesia', 'https://synthesia.io', 'Video', 'الفيديو', 'Presenter videos', 'ينتج فيديوهات بمقدّمين افتراضيين (أفاتار) يقرؤون نصاً تكتبه، مناسب للتدريب والعروض داخل الشركات.', 'unknown'),
('heygen', 'HeyGen', 'https://heygen.com', 'Video', 'الفيديو', 'Avatar videos', 'ينشئ فيديوهات بأفاتار ناطق، ويدعم ترجمة الفيديو ودبلجته إلى عدة لغات.', 'unknown'),
('veed', 'VEED', 'https://veed.io', 'Video', 'الفيديو', 'Video editing', 'محرر فيديو عبر المتصفح مع ترجمات تلقائية وأدوات ذكاء اصطناعي للتحسين.', 'unknown'),
('kapwing', 'Kapwing', 'https://kapwing.com', 'Video', 'الفيديو', 'Social videos', 'محرر فيديو عبر الويب لمحتوى التواصل الاجتماعي مع ترجمات وأدوات ذكية.', 'unknown'),
('descript', 'Descript', 'https://descript.com', 'Video', 'الفيديو', 'Transcript editing', 'يحرر الفيديو والصوت عن طريق تعديل النص المفرَّغ منهما كأنه مستند.', 'unknown')
ON CONFLICT (id) DO UPDATE SET
  name=EXCLUDED.name, url=EXCLUDED.url, category=EXCLUDED.category,
  category_ar=EXCLUDED.category_ar, focus=EXCLUDED.focus,
  description_ar=EXCLUDED.description_ar, pricing=EXCLUDED.pricing;
