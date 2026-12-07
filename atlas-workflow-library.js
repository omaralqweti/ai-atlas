export const workflowLibrary = [
  {
    id: "evidence-map", category: "Research",
    title: ["خريطة أدلة", "Evidence map"],
    steps: [
      ["حدّد ادعاءً ومعيار قبول المصدر", "Define a claim and acceptable source types"],
      ["اربط كل نتيجة بصفحتها وعينتها", "Map each finding to its page and sample"],
      ["ميّز الاتفاق والتعارض والأسئلة المفتوحة", "Mark agreement, disagreement and unanswered questions"],
    ]
  },
  {
    id: "reading-list", category: "Research",
    title: ["قائمة قراءة مشروحة", "Annotated reading list"],
    steps: [
      ["حدّد سؤال القراءة ومستوى القارئ", "Choose a reading question and reader level"],
      ["انتقِ مراجع من زوايا مختلفة وسجّل روابطها", "Select references with different perspectives and record links"],
      ["اكتب سبب قراءة كل مرجع ورتّب القائمة", "Explain each selection and order the reading list"],
    ]
  },
  {
    id: "fact-check", category: "Research",
    title: ["تدقيق ادعاءات مقال", "Article fact check"],
    steps: [
      ["استخرج الادعاءات القابلة للتحقق في جدول", "List verifiable claims in a table"],
      ["قارن كل ادعاء بمصدر أولي مؤرّخ", "Compare each claim with a dated primary source"],
      ["حرّر الادعاءات غير المسندة وأرفق المراجع", "Revise unsupported claims and attach citations"],
    ]
  },
  {
    id: "survey", category: "Research",
    title: ["استبيان صفّي", "Classroom survey"],
    steps: [
      ["حدّد قرارًا ستساعد الإجابات في اتخاذه", "Identify a decision the answers should inform"],
      ["اكتب أسئلة محايدة بدون معرّفات شخصية", "Draft neutral questions without personal identifiers"],
      ["جرّب الاستبيان على مثال وتحقق من وضوح الخيارات", "Pilot the survey and check the clarity of its options"],
    ]
  },
  {
    id: "method-review", category: "Research",
    title: ["مراجعة منهجية تجربة", "Review an experiment design"],
    steps: [
      ["حدّد المتغير المستقل والنتيجة المقاسة", "Identify the independent variable and measured outcome"],
      ["دوّن العوامل المربكة المحتملة وطريقة ضبطها", "List possible confounders and controls"],
      ["قارن الاستنتاجات بحدود تصميم التجربة", "Compare the conclusions with the limits of the design"],
    ]
  },
  {
    id: "minutes", category: "Writing",
    title: ["محضر اجتماع", "Meeting minutes"],
    steps: [
      ["استخرج القرارات من ملاحظات مأذون بمشاركتها", "Extract decisions from notes approved for sharing"],
      ["اربط كل إجراء بمسؤول وموعد متفق عليه", "Assign each action its agreed owner and deadline"],
      ["راجع المسودة مع المشاركين قبل توزيعها", "Review the draft with participants before distribution"],
    ]
  },
  {
    id: "brief", category: "Writing",
    title: ["موجز تحريري", "Editorial brief"],
    steps: [
      ["حدّد القارئ والسؤال الذي يريد إجابته", "Identify the reader and the question to answer"],
      ["رتّب محاور المقال وأضف مرجعًا لكل محور", "Outline sections and attach a reference to each"],
      ["اكتب شروط قبول المسودة وحدّ الطول", "Write acceptance criteria and a length limit"],
    ]
  },
  {
    id: "faq", category: "Writing",
    title: ["أسئلة دعم شائعة", "Support FAQ"],
    steps: [
      ["اجمع أسئلة متكررة بعد حذف بيانات أصحابها", "Collect recurring questions and remove identifying details"],
      ["اكتب إجابة مباشرة وخطوة عملية لكل سؤال", "Write a direct answer and one action for each question"],
      ["جرّب الخطوات على النسخة الحالية من المنتج", "Test each instruction on the current product"],
    ]
  },
  {
    id: "translation", category: "Writing",
    title: ["مراجعة ترجمة عربية", "Arabic translation review"],
    steps: [
      ["حدّد المصطلحات والأسماء التي يجب الحفاظ عليها", "List terms and names that must be preserved"],
      ["قارن الترجمة بالأصل جملة بجملة", "Compare the translation with the original sentence by sentence"],
      ["راجع الأرقام واتجاه النص في النسخة النهائية", "Check numbers and text direction in the final layout"],
    ]
  },
  {
    id: "release-notes", category: "Writing",
    title: ["ملاحظات إصدار", "Release notes"],
    steps: [
      ["اجمع التغييرات التي وصلت إلى الإصدار المحدد", "Collect changes shipped in the specified release"],
      ["صف أثر كل تغيير على المستخدم بمثال", "Describe each user-facing change with an example"],
      ["تحقق من أرقام الإصدارات وروابط الإصلاحات", "Verify version numbers and links to fixes"],
    ]
  },
  {
    id: "glossary", category: "Writing",
    title: ["مسرد ثنائي اللغة", "Bilingual glossary"],
    steps: [
      ["استخرج المصطلحات المتكررة من مستند واحد", "Extract recurring terms from one document"],
      ["اكتب تعريفًا ومقابلًا عربيًا ومثالًا لكل مصطلح", "Write a definition, Arabic equivalent and example for each term"],
      ["وحّد المصطلحات في المستند وفق المسرد", "Apply the glossary consistently across the document"],
    ]
  },
  {
    id: "plain-language", category: "Writing",
    title: ["تبسيط دليل إرشادي", "Plain-language instructions"],
    steps: [
      ["حدّد أين يتوقف القارئ عند تجربة الدليل", "Identify where a reader gets stuck using the guide"],
      ["قسّم التعليمات إلى أفعال قصيرة ومخرجات واضحة", "Split instructions into short actions and observable outcomes"],
      ["اطلب من قارئ جديد تنفيذها وسجّل مواضع الالتباس", "Have a new reader follow them and record points of confusion"],
    ]
  },
  {
    id: "flashcards", category: "Learning",
    title: ["بطاقات استذكار", "Recall cards"],
    steps: [
      ["حوّل أهداف الدرس إلى أسئلة قصيرة", "Turn learning objectives into short questions"],
      ["اكتب إجابة واحدة يمكن التحقق منها لكل بطاقة", "Write one checkable answer per card"],
      ["اختبر البطاقات وكرّر المتعثّر منها بعد فاصل", "Test recall and revisit missed cards after a delay"],
    ]
  },
  {
    id: "practice-set", category: "Learning",
    title: ["ورقة تمارين متدرجة", "Graded practice set"],
    steps: [
      ["حدّد مهارة واحدة وثلاث درجات للصعوبة", "Choose one skill and three difficulty levels"],
      ["صمّم مسألة وحلًا مشروحًا لكل مستوى", "Design a problem and worked solution at each level"],
      ["حلّ المسائل دون مفتاح الإجابة لتدقيقها", "Solve the problems without the answer key to check them"],
    ]
  },
  {
    id: "rubric", category: "Learning",
    title: ["سُلّم تقييم مشروع", "Project rubric"],
    steps: [
      ["حوّل المطلوب إلى معايير قابلة للملاحظة", "Translate the assignment into observable criteria"],
      ["صف الأداء المقبول والمتقدم لكل معيار", "Describe acceptable and advanced performance per criterion"],
      ["قيّم عينة مجهولة وعدّل الأوصاف الملتبسة", "Score an anonymous sample and revise ambiguous descriptors"],
    ]
  },
  {
    id: "revision-plan", category: "Learning",
    title: ["خطة مراجعة أسبوعية", "Weekly revision plan"],
    steps: [
      ["اختبر الفهم دون الرجوع إلى الملاحظات", "Test recall without consulting notes"],
      ["وزّع الوقت على المفاهيم الأضعف أولًا", "Allocate time to the weakest concepts first"],
      ["أعد اختبارها في نهاية الأسبوع وقارن النتيجة", "Retest at the end of the week and compare results"],
    ]
  },
  {
    id: "peer-feedback", category: "Learning",
    title: ["مراجعة أقران", "Peer feedback"],
    steps: [
      ["اختر معيارين واتفق على شكل الملاحظات", "Agree on two criteria and a feedback format"],
      ["استشهد بمقطع من العمل لكل ملاحظة", "Cite one passage from the work per comment"],
      ["اختر تعديلًا وراجع أثره وفق المعيارين", "Make a revision and reassess it against both criteria"],
    ]
  },
  {
    id: "poster", category: "Design",
    title: ["ملصق فعالية", "Event poster"],
    steps: [
      ["اجمع العنوان والتاريخ والمكان من المنظّم", "Confirm the title, date and venue with the organizer"],
      ["صمّم تراتبية تبرز التاريخ وطريقة التسجيل", "Design a hierarchy emphasizing the date and registration"],
      ["افحص القراءة بالحجم المطبوع وعلى الهاتف", "Check legibility at print size and on a phone"],
    ]
  },
  {
    id: "palette", category: "Design",
    title: ["لوحة ألوان ميسّرة", "Accessible color palette"],
    steps: [
      ["احصر أزواج النص والخلفية في الواجهة", "Inventory text and background pairs in the interface"],
      ["قِس التباين واختر بدائل للأزواج الضعيفة", "Measure contrast and choose alternatives for weak pairs"],
      ["اختبر الحالات النشطة ورسائل الخطأ دون الاعتماد على اللون", "Test active states and error messages without relying on color"],
    ]
  },
  {
    id: "wireframe", category: "Design",
    title: ["مخطط شاشة خدمة", "Service wireframe"],
    steps: [
      ["حدّد أهم مهمة يدخل المستخدم لإنجازها", "Identify the main task a visitor needs to complete"],
      ["ارسم الشاشات اللازمة من الدخول إلى التأكيد", "Sketch the screens from entry to confirmation"],
      ["نفّذ اختبار مهمة واحدة وعدّل نقطة التعثّر", "Run a single-task walkthrough and revise the sticking point"],
    ]
  },
  {
    id: "icons", category: "Design",
    title: ["مجموعة أيقونات مفهومة", "Icon comprehension check"],
    steps: [
      ["اختر إجراءات تحتاج أيقونات وسمّها بوضوح", "Choose actions needing icons and label them clearly"],
      ["ارسم أشكالًا متّسقة في شبكة موحّدة", "Draw consistent shapes on a shared grid"],
      ["اختبر الفهم بالحجم الفعلي مع تسميات نصية", "Check comprehension at actual size with text labels"],
    ]
  },
  {
    id: "handout", category: "Design",
    title: ["نشرة قابلة للطباعة", "Printable handout"],
    steps: [
      ["لخّص الرسالة الرئيسية في صفحة واحدة", "Fit the main message onto one page"],
      ["اضبط الهوامش وأحجام العناوين والنص", "Set margins, heading sizes and body text"],
      ["اطبع نسخة رمادية وتحقق من القراءة والقص", "Print in grayscale and check legibility and clipping"],
    ]
  },
  {
    id: "alt-text", category: "Images",
    title: ["وصف صور تعليمي", "Instructional image descriptions"],
    steps: [
      ["حدّد وظيفة كل صورة في سياق الدرس", "Identify each image's purpose in the lesson"],
      ["صِف المعلومات البصرية اللازمة لفهم الفكرة", "Describe the visual information needed to understand the idea"],
      ["اقرأ النص مع الوصف وتحقق من اكتمال المعنى", "Read the text with its description and check for missing meaning"],
    ]
  },
  {
    id: "photo-catalog", category: "Images",
    title: ["فهرسة صور مأذونة", "Licensed photo catalog"],
    steps: [
      ["اجمع الملفات وسجّل المصدر وإذن كل صورة", "Collect files and record each source and permission"],
      ["أضف وصفًا ووسومًا قابلة للبحث لكل ملف", "Add a searchable caption and tags to each file"],
      ["اختبر العثور على صورة بموضوعها وتحقق من نسبها", "Find an image by subject and verify its attribution"],
    ]
  },
  {
    id: "chart-redraw", category: "Images",
    title: ["إعادة رسم مخطط", "Redraw a chart"],
    steps: [
      ["استخرج القيم ووحداتها من المصدر الأصلي", "Extract values and units from the original source"],
      ["ارسم مخططًا بمحاور معنونة ومقياس مناسب", "Draw a chart with labeled axes and an appropriate scale"],
      ["طابق كل نقطة بيانات مع الجدول المرجعي", "Match each data point against the reference table"],
    ]
  },
  {
    id: "storyboard", category: "Images",
    title: ["لوحة مشاهد", "Storyboard"],
    steps: [
      ["قسّم القصة إلى لحظات تغيّر واضحة", "Split the story into distinct turning points"],
      ["ارسم إطارًا لكل لحظة مع زاوية التصوير", "Sketch a frame for each moment with a camera angle"],
      ["رتّب الإطارات وتحقق من استمرارية المكان والحركة", "Sequence frames and check spatial and motion continuity"],
    ]
  },
  {
    id: "podcast", category: "Audio",
    title: ["حلقة صوتية قصيرة", "Short podcast episode"],
    steps: [
      ["اكتب مخططًا يتضمن سؤالًا ومحورين وخاتمة", "Outline a question, two discussion points and a closing"],
      ["سجّل المقاطع في مكان هادئ مع اختبار مستوى الصوت", "Record in a quiet room after checking recording levels"],
      ["حرّر الفواصل واستمع إلى النسخة النهائية بالسماعات", "Edit pauses and listen to the final cut on headphones"],
    ]
  },
  {
    id: "transcript", category: "Audio",
    title: ["تفريغ تسجيل بإذن", "Consent-based transcription"],
    steps: [
      ["تأكد من إذن المتحدثين وحدد لغة التسجيل", "Confirm speaker permission and the recording language"],
      ["فرّغ المقطع وعلّم الكلمات غير الواضحة", "Transcribe the clip and mark uncertain words"],
      ["راجع الأسماء والتوقيت بالاستماع إلى الأصل", "Check names and timing against the original audio"],
    ]
  },
  {
    id: "narration", category: "Audio",
    title: ["تعليق صوتي واضح", "Narration track"],
    steps: [
      ["اكتب نصًا يُقرأ ضمن المدة المتاحة", "Write a script that fits the allotted time aloud"],
      ["سجّل الجمل الصعبة بمقاطع منفصلة", "Record difficult sentences in separate takes"],
      ["طابق النطق والتوقيت مع المشاهد المقصودة", "Match pronunciation and timing to the intended scenes"],
    ]
  },
  {
    id: "captions", category: "Video",
    title: ["ترجمة نصية لفيديو", "Video captions"],
    steps: [
      ["قسّم الكلام إلى عبارات قصيرة كاملة المعنى", "Break speech into short meaningful phrases"],
      ["حاذِ كل عبارة مع بداية الكلام ونهايته", "Align each caption to spoken start and end times"],
      ["شاهد المقطع صامتًا وراجع القراءة والتداخل", "Watch muted and check readability and overlap"],
    ]
  },
  {
    id: "demo", category: "Video",
    title: ["عرض منتج مسجّل", "Recorded product walkthrough"],
    steps: [
      ["اختر مهمة واحدة وجهّز بيانات تجريبية", "Choose one task and prepare sample data"],
      ["سجّل خطواتها مع إخفاء المعلومات الشخصية", "Record the steps with personal information hidden"],
      ["تأكد من ظهور النتيجة النهائية وأضف تسميات توضيحية", "Verify the final result is visible and add captions"],
    ]
  },
  {
    id: "interview", category: "Video",
    title: ["مقابلة مرئية", "Video interview"],
    steps: [
      ["اتفق على الموضوع والإذن بالنشر وحدود الاقتباس", "Agree on the topic, publication consent and quotation limits"],
      ["سجّل إجابات تتضمن أمثلة واطلب توضيح الغامض", "Record example-based answers and clarify ambiguous points"],
      ["اعرض الاقتباسات المختارة في سياقها قبل النشر", "Review selected quotes in context before publication"],
    ]
  },
  {
    id: "clean-table", category: "Data",
    title: ["تنظيف جدول", "Clean a dataset"],
    steps: [
      ["افحص الأنواع والوحدات والصفوف المكررة", "Inspect types, units and duplicate rows"],
      ["سجّل قواعد معالجة القيم الناقصة وطبّقها على نسخة", "Document missing-value rules and apply them to a copy"],
      ["قارن أعداد الصفوف والمجاميع قبل التنظيف وبعده", "Compare row counts and totals before and after cleaning"],
    ]
  },
  {
    id: "forecast", category: "Data",
    title: ["تنبؤ زمني مرجعي", "Forecast baseline"],
    steps: [
      ["رتّب السجل زمنيًا واحجز آخر فترة للاختبار", "Sort observations by time and reserve the final period"],
      ["أنشئ تنبؤًا بسيطًا من آخر قيمة معروفة", "Build a baseline forecast from the last known value"],
      ["احسب خطأ الفترة المحجوزة وقارنه بالنموذج", "Measure held-out error and compare it with the model"],
    ]
  },
  {
    id: "label-guide", category: "Data",
    title: ["دليل وسم البيانات", "Annotation guide"],
    steps: [
      ["عرّف الفئات مع مثال موجب وسالب لكل منها", "Define classes with a positive and negative example each"],
      ["وسم العينة نفسها بشكل مستقل مع مراجع آخر", "Label the same sample independently with another reviewer"],
      ["حلّل مواضع الخلاف وعدّل قاعدة الوسم", "Analyze disagreements and revise the labeling rule"],
    ]
  },
  {
    id: "dashboard", category: "Data",
    title: ["لوحة مؤشرات", "Metrics dashboard"],
    steps: [
      ["عرّف كل مؤشر ومصدره ودورية تحديثه", "Define each metric, source and update interval"],
      ["أنشئ العرض من عينة بيانات مع تاريخ القياس", "Build the view from sample data with a measurement date"],
      ["أعد حساب مؤشرين يدويًا للتحقق من المرشحات", "Recalculate two metrics by hand to validate filters"],
    ]
  },
  {
    id: "model-eval", category: "Data",
    title: ["تقييم مصنف", "Classifier evaluation"],
    steps: [
      ["افصل بيانات التدريب عن عينة الاختبار", "Separate training data from a held-out test sample"],
      ["احسب مصفوفة الالتباس حسب الفئة", "Compute a confusion matrix by class"],
      ["افحص أمثلة الأخطاء واكتب حدود الاستخدام", "Inspect misclassified examples and document usage limits"],
    ]
  },
  {
    id: "spreadsheet", category: "Data",
    title: ["تدقيق صيغ جدول", "Spreadsheet formula audit"],
    steps: [
      ["حدّد الخلايا التي تغذي الناتج النهائي", "Identify the cells feeding the final result"],
      ["جرّب قيمًا فارغة وصفرية وحدّية على نسخة", "Try empty, zero and boundary values on a copy"],
      ["طابق الناتج مع حساب مستقل وسجّل التصحيح", "Match outputs to an independent calculation and record fixes"],
    ]
  },
  {
    id: "bug-report", category: "Code",
    title: ["تقرير خلل برمجي", "Software bug report"],
    steps: [
      ["سجّل النسخة والمدخل والسلوك المتوقع", "Record the version, input and expected behavior"],
      ["اختزل الخطوات إلى أصغر مثال وظيفي", "Reduce the steps to a minimal functional example"],
      ["أعد تشغيل المثال وارفق النتيجة المنقّحة", "Rerun the example and attach the redacted result"],
    ]
  },
  {
    id: "refactor", category: "Code",
    title: ["إعادة تنظيم دالة", "Refactor a function"],
    steps: [
      ["صف عقد الدالة وعرّف حالات الحدود", "Describe the function contract and its boundary cases"],
      ["أضف فحوصًا تحفظ السلوك ثم بسّط التنفيذ", "Add behavior checks and simplify the implementation"],
      ["شغّل الفحوص وقارن نواتج المدخلات السابقة", "Run checks and compare outputs for existing inputs"],
    ]
  },
  {
    id: "api-guide", category: "Code",
    title: ["دليل استخدام واجهة برمجية", "API quickstart"],
    steps: [
      ["اختر عملية قراءة وحدّد مدخلاتها المطلوبة", "Choose a read operation and identify required inputs"],
      ["اكتب مثالًا ببيانات تجريبية ومخرجات متوقعة", "Write an example with sample data and expected output"],
      ["نفّذ المثال في بيئة نظيفة وتحقق من التعليمات", "Run the example in a clean environment and verify instructions"],
    ]
  },
  {
    id: "offline-test", category: "Code",
    title: ["اختبار وضع عدم الاتصال", "Offline walkthrough"],
    steps: [
      ["اختر مسارًا ودوّن البيانات اللازمة له", "Choose a journey and list the data it requires"],
      ["افتحه مرة ثم افصل الشبكة وأعد التحميل", "Visit once, disconnect and reload"],
      ["أعد الاتصال واختبر بقاء التعديلات المحلية", "Reconnect and check that local edits persist"],
    ]
  },
  {
    id: "project-scope", category: "Productivity",
    title: ["نطاق مشروع صغير", "Small project scope"],
    steps: [
      ["عرّف المستفيد والمخرج القابل للتسليم", "Identify the beneficiary and deliverable"],
      ["قسّم العمل إلى مهام ذات مسؤول وموعد", "Split the work into tasks with an owner and due date"],
      ["اتفق على اختبار قبول لكل مخرج", "Agree on an acceptance check for each deliverable"],
    ]
  },
  {
    id: "handoff", category: "Productivity",
    title: ["تسليم مشروع", "Project handoff"],
    steps: [
      ["اجمع روابط الملفات والإصدارات المعتمدة", "Collect links to approved files and versions"],
      ["دوّن الأعمال المفتوحة ومن يتابع كل عمل", "List open tasks and the person handling each"],
      ["اطلب من المستلم تنفيذ خطوة من التعليمات", "Ask the recipient to perform one step from the instructions"],
    ]
  },
  {
    id: "retrospective", category: "Productivity",
    title: ["مراجعة بعد التنفيذ", "Project retrospective"],
    steps: [
      ["قارن الهدف بالمدة والنتيجة الفعليتين", "Compare the goal to actual duration and results"],
      ["استخرج سببًا واحدًا لكل تأخير مدعوم بالأدلة", "Identify an evidence-backed cause for each delay"],
      ["اختر تحسينًا قابلًا للقياس وحدّد موعد مراجعته", "Choose one measurable improvement and a review date"],
    ]
  },
  {
    id: "tool-pilot", category: "Productivity",
    title: ["تجربة أداة لفريق", "Team tool pilot"],
    steps: [
      ["اتفق على مهمة تجريبية ومقياس نجاح", "Agree on a trial task and success measure"],
      ["نفّذ المهمة ببيانات تجريبية وسجّل الوقت والقيود", "Run the task with sample data and record time and limitations"],
      ["قارن النتيجة بالطريقة الحالية ووثّق قرار الفريق", "Compare against current practice and document the team decision"],
    ]
  },
  {
    id: "archive", category: "Productivity",
    title: ["أرشفة ملفات مشروع", "Archive a project"],
    steps: [
      ["احصر الملفات النهائية وحدّد ما يخص كل تسليم", "Inventory final files and map them to deliverables"],
      ["أنشئ فهرسًا يتضمن النسخة والمالك وصلاحية الوصول", "Build an index with version, owner and access level"],
      ["اختبر استرجاع ملف من الأرشيف وفتحه بنجاح", "Retrieve a file from the archive and verify it opens"],
    ]
  },
];
