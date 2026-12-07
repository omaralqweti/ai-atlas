export const courses = [
  {
    id: 'study', title: ['الدراسة والمراجعة', 'Study and revision'], tools: ['notebooklm', 'quizlet'],
    tasks: [
      ['قسّم فقرة من كتابك إلى ثلاثة مفاهيم رئيسية.', 'Split a textbook paragraph into three key concepts.'],
      ['اطلب سؤالًا لكل مفهوم وأجب قبل عرض الحل.', 'Request one question per concept and answer before revealing the solution.'],
      ['قارن الإجابات بالكتاب وأعد السؤال الذي أخطأت فيه.', 'Check against the textbook and retry a missed question.']
    ],
    quiz: [['أي طريقة تكشف ما فهمته؟', 'Which method reveals what you understood?'],
      ['أقرأ الحل ثم أقيّم سهولته.', 'Read the solution and rate how easy it looks.'],
      ['أجيب من الذاكرة ثم أقارن بالمصدر.', 'Answer from memory, then check the source.'], 1,
      ['المحاولة قبل رؤية الحل تكشف الفجوات في فهمك.', 'Attempting it before seeing the answer exposes gaps in your understanding.']]
  },
  {
    id: 'research', title: ['بحث بمراجع قابلة للتحقق', 'Research with verifiable sources'], tools: ['semantic-scholar', 'elicit'],
    tasks: [
      ['صغ سؤالًا محددًا وحدد نوع المصدر المطلوب.', 'Ask a narrow question and name the type of evidence you need.'],
      ['ابحث عن مصدرين أصليين وسجّل الرابط والتاريخ.', 'Find two primary sources and record their URLs and dates.'],
      ['اربط كل ادعاء بفقرة أو صفحة. افصل النتائج التي لا يدعمها المصدر.', 'Attach each claim to a passage or page. Separate claims the source does not support.']
    ],
    quiz: [['اقترحت الأداة مرجعًا يبدو مقنعًا. ماذا تفعل؟', 'The tool suggests a convincing citation. What do you do?'],
      ['أفتح المرجع وأتحقق من العنوان والادعاء.', 'Open it and verify the title and claim.'],
      ['أعتمده إذا كان تنسيق الاسم صحيحًا.', 'Accept it if the author name is formatted correctly.'], 0,
      ['قد يكون المرجع موجودًا ومع ذلك لا يدعم الادعاء. تحقق من الاثنين.', 'A source can exist and still fail to support the claim. Check both.']]
  },
  {
    id: 'slides', title: ['عرض من فكرة واحدة', 'A presentation from one idea'], tools: ['canva', 'gamma'],
    tasks: [
      ['حدّد الجمهور ورسالة العرض في جملة واحدة.', 'Define the audience and the one-sentence message.'],
      ['ضع رسالة واحدة لكل شريحة وراجع دقة الأرقام.', 'Keep one point per slide and verify numerical claims.'],
      ['اختبر قراءة النص على الهاتف وصدّر نسخة للمراجعة.', 'Check readability on a phone and export a review copy.']
    ],
    quiz: [['أي شريحة أسهل على الجمهور؟', 'Which slide is easier to follow?'],
      ['ثلاث فقرات صغيرة تتكرر مع كلام المقدّم.', 'Three small paragraphs that repeat the speaker.'],
      ['عنوان يذكر الفكرة وشاهد واحد يدعمها.', 'A headline stating the point and one visual that supports it.'], 1,
      ['العنوان الواضح يوجّه النظر إلى الدليل دون ازدحام النص.', 'A clear headline draws attention to the evidence without crowding the slide.']]
  },
  {
    id: 'basics', title: ['اختبر إجابة من نموذج لغوي', 'Evaluate a language model answer'], tools: ['chatgpt', 'gemini'],
    tasks: [
      ['اختر سؤالًا تعرف إجابته واكتب معيارين لقبولها.', 'Choose a question with a known answer and write two acceptance criteria.'],
      ['جرّب صياغتين للسؤال وسجّل اختلاف النتيجة.', 'Try two phrasings and record what changes.'],
      ['افصل دقة المعلومة عن جودة الأسلوب، ثم جرّب سؤالًا جديدًا بالمعيار نفسه.', 'Score factual accuracy separately from style, then apply the same checks to a new question.']
    ],
    quiz: [['هل تدل نبرة الثقة على الدقة؟', 'Does a confident tone establish accuracy?'],
      ['لا، أتحقق من الأدلة.', 'No, I verify the evidence.'],
      ['نعم، خصوصًا إذا كانت الإجابة طويلة.', 'Yes, especially for a long answer.'], 0,
      ['يقيس التحقق صحة المعلومة، بينما النبرة قرار أسلوبي.', 'Verification measures the claim. Tone is a stylistic choice.']]
  },
  {
    id: 'prompt-practice', title: ['صمّم برومبت قابلًا للاختبار', 'Design a testable prompt'], tools: ['claude', 'chatgpt'],
    tasks: [
      ['اكتب مهمة واحدة مع عيّنة مدخلات غير حساسة.', 'Write one task and use a non-sensitive sample input.'],
      ['حدد شكل المخرَج ومعيار رفضه، مثل عدم تجاوز 80 كلمة.', 'Specify the output and a failure condition, such as exceeding 80 words.'],
      ['أعد الاختبار على عيّنة قصيرة وأخرى طويلة، وغيّر شرطًا واحدًا فقط.', 'Retest on a short and long sample while changing only one constraint.']
    ],
    quiz: [['ما الذي يجعل المقارنة بين نسختين قابلة للتفسير؟', 'What makes a comparison between two versions interpretable?'],
      ['أبدّل النموذج والمدخل وشكل الإجابة معًا.', 'Change the model, input and format together.'],
      ['أثبّت المدخل والنموذج وأعدّل تعليمة واحدة.', 'Keep input and model fixed and change one instruction.'], 1,
      ['تغيير عامل واحد يساعدك على ربط الفرق بالتعديل نفسه.', 'Changing one factor helps you attribute the difference to that edit.']]
  },
  {
    id: 'coding', title: ['راجع اقتراحًا برمجيًا باختبار', 'Check a code suggestion with tests'], tools: ['aider', 'continue'],
    tasks: [
      ['اختر دالة صغيرة وحدد سلوكها في حالة عادية وحدّية.', 'Pick a small function and specify normal and boundary behavior.'],
      ['اطلب تعديلًا محدودًا، واقرأ الفرق قبل تشغيله في مشروع تجريبي.', 'Request a narrow edit and read the diff before running it in a sandbox project.'],
      ['أضف اختبارًا للحالة التي فشلت وآخر للسلوك القديم الذي تريد الاحتفاظ به.', 'Add a test for the failure and one for existing behavior that must survive.']
    ],
    quiz: [['كيف تتأكد من أن إصلاح حدود التقريب لم يكسر النتائج العادية؟', 'How do you check a rounding fix preserves ordinary results?'],
      ['أختبر الحد وحالة عادية بالقيم المتوقعة.', 'Assert expected results for both the boundary and a normal case.'],
      ['أكتفي بأن البرنامج بدأ دون رسالة خطأ.', 'Check only that the program starts.'], 0,
      ['اختبار البداية لا يقيس قيمة الإخراج أو سلوك التقريب.', 'Startup does not verify returned values or rounding behavior.']]
  },
  {
    id: 'web', title: ['ابنِ صفحة تعمل على الهاتف', 'Build a page that works on phones'], tools: ['figma', 'bolt'],
    tasks: [
      ['حدّد مهمة الزائر الأولى وارسم مسارها في شاشة واحدة.', 'Define the visitor’s first task and sketch it on one screen.'],
      ['ابنِ صفحةً من عنوان ووصف وإجراء واحد واضح، مع استجابة لأحجام الشاشة.', 'Build a responsive page with a title, explanation and one clear action.'],
      ['جرّب عرض 320 بكسل ولوحة المفاتيح وحالة فشل الإرسال قبل النشر.', 'Test at 320 px, with a keyboard, and on submission failure before publishing.']
    ],
    quiz: [['أداة التنقل لا تُفتح بلوحة المفاتيح. ما الاختبار التالي؟', 'The navigation cannot be opened by keyboard. What should you test next?'],
      ['تأثير المرور بالمؤشر فقط.', 'Only its pointer hover effect.'],
      ['ترتيب التركيز وفتحها وإغلاقها بواسطة الأزرار.', 'Focus order and opening and closing it with keys.'], 1,
      ['يحتاج مستخدم لوحة المفاتيح إلى مسار كامل للوصول والتنفيذ والعودة.', 'Keyboard users need to reach, activate and exit the control.']]
  },
  {
    id: 'content', title: ['حوّل مصدرًا إلى محتوى قصير', 'Turn a source into short-form content'], tools: ['descript', 'canva'],
    tasks: [
      ['اختر مادة تملك حق استخدامها وحدّد نقطة واحدة ترغب بإيصالها.', 'Select material you can reuse and identify the point you want to communicate.'],
      ['اكتب افتتاحية ثم دليلًا واحدًا ثم خاتمة قصيرة. احتفظ بتوقيت الاقتباس.', 'Write a hook, one supporting point and a short close. Retain the quote timestamp.'],
      ['راجع الترجمة النصية وحقوق الصور، وجرّب مشاهدة المقطع بدون صوت.', 'Review captions and image rights, and watch the clip without audio.']
    ],
    quiz: [['ما الذي تراجعه قبل نشر المقطع؟', 'What should you review before publishing?'],
      ['حقوق المادة ومدى فهمه دون صوت.', 'Reuse rights and whether it can be understood without audio.'],
      ['عدد الانتقالات البصرية فقط.', 'Only the number of visual transitions.'], 0,
      ['تجعل الترجمة المحتوى مفهومًا وتحتاج المواد إلى إذن مناسب.', 'Captions support comprehension, and reused material needs appropriate permission.']]
  },
  {
    id: 'design', title: ['اختبر اتجاهين بصريين في نفس المهمة', 'Compare two visual approaches'], tools: ['figma', 'adobe-firefly'],
    tasks: [
      ['اختر رسالة وجمهورًا ومقاس إخراج ثابتًا.', 'Choose one message, audience and output size.'],
      ['صمّم نسختين تختلفان في متغير واحد مثل التباين أو توزيع النص.', 'Create two versions that differ in one variable, such as contrast or text position.'],
      ['اعرضهما بحجم هاتف واطلب من شخص قراءة الرسالة دون شرح مسبق.', 'Show them at phone size and ask someone to read the message without prompting.']
    ],
    quiz: [['كيف تعرف هل تعديل الخط ساعد على القراءة؟', 'How do you tell whether the type change improved readability?'],
      ['أغيّر الألوان والخط وتخطيط الصفحة مرة واحدة.', 'Change colors, type and layout together.'],
      ['أثبّت المحتوى والمقاس وأجرّب قراءة النسختين.', 'Keep content and size fixed and test both versions.'], 1,
      ['يتيح لك اختبار متغير واحد ملاحظة أثره على المهمة الأساسية.', 'An isolated change makes its effect on the reading task easier to see.']]
  },
  {
    id: 'automation', title: ['أتمتة مهمة مع خطوة مراجعة', 'Automate a task with a review step'], tools: ['n8n', 'make'],
    tasks: [
      ['ارسم المدخل والمخرج وحدّد متى يمكن إعادة العملية بأمان.', 'Map inputs and outputs, and identify when the job can safely be retried.'],
      ['شغّل مسارًا تجريبيًا ببيانات غير فعلية، وسجّل حالات المواد الناقصة.', 'Run a test workflow on dummy records and log the missing-input cases.'],
      ['أضف مراجعة بشرية قبل أي إرسال أو نشر، ثم دوّن خطة إيقاف المسار.', 'Add a human review step before sending or publishing, and document how to stop the workflow.']
    ],
    quiz: [['أعادت الخدمة المحاولة بعد استجابة متأخرة، فما أول ما تتحقق منه؟', 'A timeout triggers a retry. What should you check first?'],
      ['أن المحاولة الثانية لم تُرسل أو تحفظ النتيجة مرتين.', 'Whether the retry sends or saves the result twice.'],
      ['أن لون زر التنفيذ تغيّر.', 'Whether the run button changed color.'], 0,
      ['قد ينفّذ الطرف الآخر الإجراء رغم انتهاء مهلة الرد؛ خفّف أثر التكرار قبل التشغيل الحقيقي.', 'The remote action may have succeeded despite the timeout. Handle duplicates before going live.']]
  },
  {
    id: 'local-models', title: ['اختبر نموذجًا محليًا صغيرًا', 'Try a small local model'], tools: ['transformers-js', 'ollama'],
    tasks: [
      ['افتح مختبر أطلس وراجع حجم الملفات ورخصة النموذج قبل الموافقة على تنزيله.', 'Open the Atlas Lab and review the file size and model license before approving the download.'],
      ['جرّب نصين متقاربين وآخرين مختلفين باستخدام مهمة التشابه.', 'Run the similarity task on a related pair and an unrelated pair.'],
      ['قارن الترتيب، ثم قرر الاحتفاظ بالأوزان في المتصفح أو إزالتها.', 'Compare their ranking, then decide whether to keep the weights in browser storage.']
    ],
    quiz: [['أي نتيجة تكفي لإثبات أن إجابة النموذج صحيحة؟', 'Which result proves the model’s answer is factually true?'],
      ['تشابه مرتفع بين نصين.', 'A high similarity score between two texts.'],
      ['أحتاج تحققًا مستقلًا من الادعاء.', 'I need independent verification of the claim.'], 1,
      ['التشابه يقيس قرب التمثيل النصي. يمكن لنصين متشابهين تكرار الخطأ نفسه.', 'Similarity measures closeness in the representation. Two similar texts can repeat the same error.']]
  },
  {
    id: 'privacy', title: ['راجع الخصوصية قبل رفع ملف', 'Check privacy before uploading a file'], tools: ['ollama', 'docling'],
    tasks: [
      ['حدّد من يستطيع رؤية الملف وما الذي يلزم للمهمة فعلًا.', 'Identify who can see the file and what the task actually needs.'],
      ['أنشئ عيّنة منزوعة الأسماء والأرقام الشخصية وقارنها بالناتج المتوقع.', 'Create a de-identified sample and compare it with the required output.'],
      ['راجع سياسة الاحتفاظ بالملفات والأذونات، وجرّب خيارًا محليًا إذا ناسب المهمة.', 'Check retention and permissions, and try a local option if it fits.']
    ],
    quiz: [['أي عيّنة تصلح لتجربة تلخيص بيانات العملاء؟', 'Which sample is suitable for a customer-data summary trial?'],
      ['ملف بصفوف تركيبية ومعلومات لازمة فقط.', 'A synthetic sample containing only necessary fields.'],
      ['الملف الأصلي كاملًا مع البريد والأرقام.', 'The full original file with emails and phone numbers.'], 0,
      ['عينة اختبار غير شخصية تكفي للتحقق من التنسيق والأسلوب قبل تقييم النتيجة على بيانات مصرح بها.', 'A non-personal sample can check format and style before using authorized real data.']]
  }
];

const categories = {
  study: ['الدراسة', 'Study'], research: ['البحث', 'Research'], code: ['البرمجة', 'Coding'],
  design: ['التصميم', 'Design'], content: ['المحتوى', 'Content'], data: ['البيانات', 'Data'],
  project: ['المشاريع', 'Projects'], automation: ['الأتمتة', 'Automation'], privacy: ['الخصوصية', 'Privacy']
};

export const supplementalPrompts = [
  ['study','بطاقات استرجاع','Make retrieval cards','حوّل [الدرس] إلى ست بطاقات. اسأل عن فكرة واحدة في كل بطاقة. ضع المثال خلف البطاقة وعلّم أي فكرة لم تظهر في الدرس.','Turn [lesson] into six cards. Ask one idea per card, place an example on the reverse, and mark anything not in the lesson.'],
  ['study','درس في عشر دقائق','Plan a ten-minute lesson','خطّط عشر دقائق لمراجعة [المفهوم]. خصّص دقيقتين للتشخيص وسؤالًا ختاميًا. بيّن ماذا أفعل عند إجابة خاطئة.','Plan ten minutes on [concept]. Reserve two minutes for diagnosis and end with an exit question. Explain what to do after an incorrect response.'],
  ['study','سلم تلميحات','Build a hint ladder','حلّل [السؤال] وقدّم ثلاثة تلميحات تبدأ بتحديد القانون وتنتهي بإعداد المعادلة. ضع الحل في فقرة مستقلة بعد التلميح الثالث.','Analyze [question] and give three hints from identifying the principle to setting up the equation. Put the solution after all three hints.'],
  ['study','مراجعة متباعدة','Schedule spaced practice','رتّب [المهارات] خلال [الأيام]. خصّص مراجعتين لكل مهارة ضعيفة واذكر تمرين استرجاع محددًا في كل جلسة.','Schedule [skills] across [days]. Give weak skills two review slots and name one concrete retrieval task per session.'],
  ['study','سجل الأخطاء','Turn errors into practice','صنّف أخطائي في [الحلول] إلى فهم أو حساب أو قراءة السؤال. اكتب تمرينًا صغيرًا لكل نمط واذكر كيف أراجع الإجابة.','Sort errors in [solutions] into concept, calculation, or reading. Give one short practice item per pattern and a way to check it.'],
  ['study','شرح بتشبيه','Explain with an analogy','اشرح [المفهوم] بتشبيه واحد مناسب لـ[المستوى]. ثم حدد نقطة يختلف فيها التشبيه عن المفهوم واكتب سؤال تطبيق.','Explain [concept] with one analogy for [level]. Identify where the analogy breaks and give an application question.'],
  ['study','مقارنة مفاهيم متشابهة','Contrast similar concepts','قارن [مفهومين] وفق التعريف، علامة التمييز، ومثال معاكس. قدّم مثالًا جديدًا أستطيع تصنيفه بنفسي.','Compare [two concepts] by definition, distinguishing clue, and counterexample. Offer a fresh example for me to classify.'],
  ['study','اختبار إتقان','Create a mastery check','اصنع اختبارًا لـ[المهارة] من سؤال مباشر وسؤال تطبيق. حدّد معايير النجاح وقدّم تفسير كل إجابة في النهاية.','Create a mastery check for [skill] with one direct and one transfer question. State the passing criteria and explain each answer at the end.'],
  ['study','قراءة بلغة ثانية','Scaffold a reading passage','استخرج من [النص] خمس كلمات تعيق الفهم. عرّف كل كلمة في سياقها وأضف سؤالًا يختبر الفكرة الرئيسية.','Choose five words from [passage] that may block comprehension. Define them in context and ask one main-idea question.'],
  ['study','تدريب وحدات القياس','Practice unit conversions','ابنِ تمارين على [التحويل] تزداد صعوبتها. أظهر مسار إلغاء الوحدات في الحل واذكر موضع خطأ عشري شائع.','Build increasing practice on [conversion]. Show unit cancellation in the solutions and one common decimal mistake.'],
  ['research','تحويل موضوع إلى سؤال','Narrow a research topic','حوّل [الموضوع] إلى سؤال يحدد المجتمع والفترة والمقياس. اقترح كلمات بحث ومقياسًا بديلًا إذا لم تتوفر البيانات.','Turn [topic] into a question with a population, time window and measure. Suggest search terms and a substitute measure if data are scarce.'],
  ['research','مصفوفة الأدلة','Build an evidence matrix','من [المصادر] أنشئ جدولًا يحتوي الادعاء، الاقتباس القصير، الموضع، وحدود الدليل. استخدم «غير متاح» عند غياب الموضع.','From [sources], tabulate claim, brief quote, location and evidence limits. Use “unavailable” when you do not have the location.'],
  ['research','فحص مرجع','Check a citation','افحص عناصر [المرجع] مقابل [بيانات المصدر]. اعرض فروق المؤلف والسنة والعنوان وأشر إلى أي حقل لا يمكن التحقق منه.','Compare [citation] with [source metadata]. Report author, year and title differences, and flag fields you cannot verify.'],
  ['research','تمييز الارتباط والسببية','Check causal claims','اقرأ [النتيجة] و[تصميم الدراسة]. بيّن ما الذي يدعمه التصميم، وافصل الادعاء السببي عن الارتباط واقترح اختبارًا أقوى.','Read [result] and [study design]. Explain what the design supports, distinguish association from causation, and propose a stronger test.'],
  ['research','استخراج منهجية','Extract the methods','من [قسم المنهجية] استخرج العينة، مصدرها، الشروط، مقياس النتيجة، وحدود التعميم. انقل الأرقام مع وحداتها كما وردت.','Extract sample, recruitment, conditions, outcome measure and generalizability limits from [methods]. Preserve numbers and units.'],
  ['research','تلخيص اختلاف النتائج','Explain diverging findings','قارن [دراستين] من حيث العينة والمدة والمقياس. اذكر تفسيرًا ممكنًا لكل اختلاف وحدد أي تفسير يحتاج دليلًا إضافيًا.','Compare [two studies] by population, duration and outcome. Offer one possible explanation per difference and mark explanations that need evidence.'],
  ['research','تخطيط مقابلة','Draft an interview guide','اكتب خمسة أسئلة مفتوحة عن [السؤال البحثي]. تجنّب الإيحاء، وأضف سؤال متابعة واحدًا لطلب مثال محدد.','Write five open questions on [research question]. Avoid leading language and add a follow-up asking for a concrete example.'],
  ['research','وصف شكل علمي','Describe a scientific figure','صف [الشكل] بالبدء بالمحاور والوحدات وحجم العينة. لخص النمط الظاهر ثم اذكر ما لا يمكن استنتاجه منه.','Describe [figure] starting with axes, units and sample size. Summarize the visible pattern and identify what the plot cannot establish.'],
  ['research','تركيب مراجعة أدبيات','Synthesize a literature review','رتّب ملاحظات [المقالات] حسب الفكرة لا اسم المؤلف. لكل فكرة اذكر الاتفاق والخلاف وسؤالًا لا تجيب عنه المصادر.','Group notes from [articles] by idea. For each idea cite agreement, disagreement and one unresolved question.'],
  ['research','تحديد مصادر أولية','Plan a primary-source search','اقترح استراتيجية للعثور على بيانات أصلية لـ[الادعاء]. حدّد الجهة المرجحة وصيغة البحث وتاريخ الحد الزمني. لا تكتب روابط لم تتحقق منها.','Plan a primary-data search for [claim]. Name the likely publisher, search syntax and date boundary. Do not supply unchecked URLs.'],
  ['code','حالات حدّية واقعية','Find boundary cases','استخرج حالات حدّية لدالة [الدالة] وفق [العقد]. اكتب المدخل والناتج المتوقع. اذكر القرارات التي يلزم تأكيدها من صاحب المشروع.','Extract boundary cases for [function] under [contract]. Give inputs and expected outputs. Mark decisions that require owner confirmation.'],
  ['code','مراجعة فرق صغير','Review a small diff','راجع [الفرق] بحثًا عن تراجع يمكن إعادة اختباره. ابدأ بأكثر أثر قابل للإثبات وأضف اختبارًا لكل ملاحظة.','Review [diff] for reproducible regressions. Start with the strongest demonstrated impact and add a test for each finding.'],
  ['code','تصميم واجهة بيانات','Design a data interface','اقترح مخططًا لـ[الميزة] يحدد الحقول المطلوبة والاختيارية. اذكر مثال صالحًا وآخر ناقصًا وكيف يُبلغ عنه المستخدم.','Propose a schema for [feature]. Mark required and optional fields, show valid and missing examples, and explain user-facing errors.'],
  ['code','ترحيل بيانات محلية','Plan a local data migration','خطّط ترحيل [الصيغة القديمة] إلى [الجديدة]. احفظ نسخة قابلة للعودة وجرّب الترحيل على سجل ناقص وتكرار التشغيل.','Plan a migration from [old format] to [new format]. Keep a rollback copy and test a partial record and a repeated run.'],
  ['code','حدّد موضع خطأ','Trace a bug','اقرأ [الخطوات] و[السجل]. حدّد أول انحراف يمكن ملاحظته واقترح فحصًا يميّز بين سببين محتملين.','Read [reproduction] and [log]. Identify the first observable divergence and a check that distinguishes two likely causes.'],
  ['code','تقليل تحميل الواجهة','Reduce startup work','من [مخطط التحميل] حدّد ما يلزم قبل أول تفاعل وما يمكن تأجيله. اقترح قياسًا بذاكرة مؤقتة باردة قبل أي تغيير.','From [load trace], separate work needed before first input from deferrable work. Propose a cold-cache measurement before making changes.'],
  ['code','اختبار دون شبكة','Design offline checks','اختبر [مسار الواجهة] عند أول زيارة دون اتصال وبعد تثبيت التخزين المؤقت. بيّن الرسائل المتوقعة وحدود الوظائف البعيدة.','Test [UI flow] offline on a first visit and after cache install. Specify expected messages and which remote features are unavailable.'],
  ['code','مراجعة دلالات HTML','Review HTML semantics','راجع [المقطع] من منظور قارئ الشاشة. حدّد عنوان كل منطقة، اسم كل زر، ومسار لوحة المفاتيح المتوقع.','Review [fragment] for screen-reader use. Name each landmark, button and expected keyboard path.'],
  ['code','تبسيط اعتماد','Replace one dependency','اقترح بديلًا صغيرًا لـ[المكتبة] في [الاستخدام]. قارن الاستثناءات والتوافق والحجم واكتب حالتين لضبط السلوك الحالي.','Propose a smaller substitute for [dependency] in [usage]. Compare edge cases, compatibility and size, and add two behavior checks.'],
  ['code','فحص البيانات المدخلة','Plan input validation','حدّد حدود [المدخل] وفق غرضه. اقترح رسالة لكل فشل واختبارات حدودية محلية لا تتصل بأي خدمة.','Specify limits for [input] based on its purpose. Write a message per failure and local boundary tests that contact no service.'],
  ['design','تصميم حالة فارغة','Design an empty state','صمّم حالة فارغة لـ[الصفحة] تشرح السبب بلغة قصيرة وتقدّم إجراءً واحدًا. اعرض نسخة لزائر جديد ونسخة بعد فلترة.','Design an empty state for [page] with a short explanation and one action. Provide variants for first use and filtered results.'],
  ['design','مقياس خط للهاتف','Choose a mobile type scale','اقترح مقاسات عنوان ونص وأزرار لـ[الشاشة] عند عرض 320 بكسل. اذكر العناصر التي يجب أن تلتف عند تكبير النص.','Choose title, body and button sizes for [screen] at 320 px. Name elements that must wrap when text is enlarged.'],
  ['design','بنية قائمة تنقل','Organize a navigation menu','اجمع [الوجهات] حسب ما يريد الزائر إنجازه. حدّد رابطين بارزين واذكر كيف يصل بلوحة المفاتيح إلى الروابط الأخرى.','Group [destinations] by visitor intent. Pick two primary links and explain keyboard access to the remaining links.'],
  ['design','مخطط مقارنة','Layout a comparison','صمّم مقارنة [الخيارات] في مساحة ضيقة. ضع الفروق الحاسمة أولًا وحدّد كيف تُمثّل الحقول غير الموثقة.','Lay out [options] in a narrow comparison. Prioritize decisive differences and show how to label missing evidence.'],
  ['design','تسلسل بصري','Audit visual hierarchy','افحص [وصف الشاشة]. اكتب ما يراه المستخدم أولًا وثانيًا، ثم اقترح تعديلًا واحدًا يقربه من [المهمة].','Audit [screen description]. State what a user sees first and second, then propose one change to support [task].'],
  ['design','وصف بديل لصورة','Write image alternatives','اكتب نصًا بديلًا لـ[الصورة] وفق وظيفتها في [السياق]. أعط نسخة قصيرة ومعلومة إضافية تصلح لشرح مفصّل.','Write alternative text for [image] in [context]. Give a short version and a detail suitable for a longer description.'],
  ['design','وضع حركة منخفضة','Design for reduced motion','حوّل [الحركة] إلى استجابة مرئية ثابتة تناسب تقليل الحركة. احفظ إشارة النجاح وحدّد إيماءة يمكن الاستغناء عنها.','Turn [animation] into a static reduced-motion state. Preserve the success cue and identify a gesture the UI can do without.'],
  ['design','فحص اتجاهين','Audit RTL and LTR layout','راجع [المكوّن] بالعربية والإنجليزية. حدّد ما ينعكس حسب الاتجاه وما يبقى ثابتًا مثل رمز التشغيل أو اسم المنتج.','Review [component] in Arabic and English. Identify what should mirror and what should stay fixed, such as play icons or product names.'],
  ['design','تمييز أخطاء النموذج','Improve a form error state','اكتب لـ[النموذج] حالة حقل فارغ وفشل اتصال. اربط الرسالة بالحقل وأبقِ مدخل المستخدم قابلاً للاستعادة.','Write empty-field and network-error states for [form]. Associate the error with its field and preserve recoverable input.'],
  ['design','خطة اختبار قابلية استخدام','Plan a usability task','اكتب سيناريو من ثلاث خطوات لاختبار [الميزة]. اذكر معيار انتهاء موضوعيًا وسؤالًا محايدًا عن موضع الالتباس.','Write a three-step usability task for [feature]. Include an objective completion condition and a neutral question about confusion.'],
  ['content','تحويل درس إلى فيديو','Script a lesson video','حوّل [الدرس] إلى فيديو مدته [المدة]. وزّع الوقت بين الفكرة والمثال وسؤال الاسترجاع. أشر إلى مواضع الشرح البصري.','Turn [lesson] into a [duration] video. Allocate time to concept, example and retrieval question, and mark where a visual helps.'],
  ['content','إعداد تسميات صوتية','Prepare caption notes','من [النص المفرغ] استخرج أسماء تحتاج تصحيحًا ونقاط توقف طبيعية. احتفظ بمواعيد المقاطع وأشر إلى الكلام غير الواضح.','From [transcript], identify names to verify and natural sentence breaks. Retain timestamps and flag unclear speech.'],
  ['content','تحرير بالعربية الفصحى','Edit into clear Modern Standard Arabic','حرّر [النص] للفصحى الواضحة مع الحفاظ على أسماء المنتجات والأرقام. اشرح ثلاثة تغييرات ذات أثر على المعنى.','Edit [text] into clear Modern Standard Arabic, preserving product names and numbers. Explain three changes that affect meaning.'],
  ['content','صياغة وصف منتج','Write a product description','صغ وصفًا لـ[المنتج] موجّهًا إلى [الجمهور] اعتمادًا على [المواصفات]. اكتب منفعة قابلة للإثبات وحدًّا واضحًا.','Describe [product] for [audience] using [specifications]. Include one verifiable benefit and one meaningful limitation.'],
  ['content','خطة سلسلة منشورات','Plan a post series','رتّب موضوعات [القائمة] في ثلاثة منشورات تخدم القارئ بالتتابع. حدّد سؤالًا واحدًا يجيب عنه كل منشور.','Arrange [topics] into three sequential posts. Give each post one reader question to answer.'],
  ['content','تحقق قبل النشر','Create a pre-publication check','راجع [المسودة] بحثًا عن رقم أو اقتباس أو صورة تحتاج مصدرًا. لكل بند حدّد مالك المراجعة أو نوع الإذن المطلوب.','Review [draft] for numbers, quotes and images needing a source. List the reviewer or required permission for each item.'],
  ['content','بناء موجز سلسلة صوتية','Outline a podcast episode','اختر محاور لحلقة عن [الموضوع]. خصّص سؤالًا مفتوحًا لكل جزء واذكر المواد التي تحتاج إذنًا أو تحققًا.','Outline an episode on [topic]. Give one open question per segment and flag material that requires permission or verification.'],
  ['content','تجربة نسختين من العنوان','Compare headline variants','اكتب عنوانين لـ[المقال] يحفظان الادعاء نفسه. اختبر وضوح الفائدة والشروط التي يجب ذكرها لتجنب التهويل.','Write two headlines for [article] with the same claim. Check whether readers understand the benefit and the conditions that prevent overstatement.'],
  ['content','تحويل ملاحظات إلى بريد','Turn notes into an email','حوّل [الملاحظات] إلى بريد لـ[المتلقي] يضم سياقًا وطلبًا وموعدًا إن ورد. ضع [موعد مطلوب] إذا لم يرد تاريخ.','Turn [notes] into an email to [recipient] with context, a request and a date if supplied. Write [date needed] when it is missing.'],
  ['content','صياغة سؤال شائع','Draft a useful FAQ','من [الأسئلة الفعلية] انتق ثلاثة مواضيع. أجب عن كل سؤال بإجراء واحد ورابط أو مصدر من المعطيات.','Pick three topics from [real questions]. Answer each with one action and one link or source from the material.'],
  ['data','قاموس بيانات','Build a data dictionary','من [عينة الجدول] صف الحقول ووحداتها وأنواعها. افصل الأنواع الملحوظة عن الأنواع التي تستنتجها.','From [table sample], describe field types, units and meanings. Separate observed and inferred types.'],
  ['data','فحص قبل الدمج','Check a data join','راجع [جدولين] وحدّد مفاتيح الدمج وحالات التكرار. اقترح اختبار عدد الصفوف قبل الدمج وبعده وتقرير غير المتطابق.','Inspect [two tables] for join keys and duplicates. Propose before/after row counts and a report of unmatched records.'],
  ['data','معالجة النواقص','Review missing data','لخّص النواقص في [الجدول] حسب العمود. اعرض خيار الإبقاء أو الاستبعاد أو التعويض، مع افتراض كل خيار.','Summarize missingness in [table] by field. Consider retaining, excluding or imputing and state each assumption.'],
  ['data','اختيار رسم بياني','Choose a chart','اختر رسمًا للإجابة عن [السؤال] من [الحقول]. حدّد المحاور والوحدات والتجميع واكتب كيف قد يضلل مقياس غير مناسب.','Pick a chart for [question] from [fields]. Specify axes, units and aggregation, and explain one misleading scale choice.'],
  ['data','تدقيق وحدة ومقام','Audit a reported rate','راجع [النسبة] باستخدام [البسط والمقام]. هل الفترة والسكان والوحدة متطابقة؟ أعط حسابًا يمكن تكراره.','Audit [rate] with [numerator and denominator]. Check period, population and unit, and show a reproducible calculation.'],
  ['data','اختبار صيغة جدول','Test a spreadsheet formula','اقترح صيغة لـ[القاعدة] في [الجدول]. أعط توقعات الصف العادي والفارغ وصفر، واذكر الفرق بين التاريخ والنص.','Propose a formula for [rule] in [sheet]. Give expected outputs for normal, blank and zero inputs, and distinguish dates from text.'],
  ['data','مقارنة خط أساس','Compare to a baseline','قارِن [النموذج] بخط أساس بسيط على [المقياس]. اشرح بيانات الاختبار والقيود وهل الفرق يغيّر قرارًا عمليًا.','Compare [model] with a simple baseline on [metric]. Explain the test data, limitations and whether the difference changes a practical decision.'],
  ['data','خطة أخذ عينة','Plan a sampling check','خطّط أخذ عينة من [المجتمع] لفحص [الخاصية]. اذكر مصدر الانحياز وطريقة ترتيب العينة وحدًا للادعاء.','Plan a sample from [population] for [attribute]. Name a bias source, the selection method, and a limit on the conclusion.'],
  ['data','رصد تغير البيانات','Monitor dataset drift','حدّد إشارة واحدة لمراقبة تغير [الحقل] بين [فترتين]. اقترح مؤشرًا وإجراء مراجعة عند ظهور فرق غير متوقع.','Pick one drift signal for [field] across [periods]. Propose a metric and a review action for an unexpected difference.'],
  ['data','تحقق من تصنيف نصوص','Evaluate text labels','راجع [أمثلة] و[مخطط التصنيف]. ضع قاعدة لحالة غامضة وحدّد متى تقول «فئة غير محسومة».','Review [examples] and [schema]. Define a rule for an ambiguous case and when to mark a label inconclusive.'],
  ['project','شبكة اعتماديات','Map task prerequisites','حوّل [المهام] إلى جدول يحدد مخرج كل خطوة والمتطلب السابق. افصل العمل القابل للتوازي والمهام التي لا تملك تاريخًا.','Turn [tasks] into a table of outputs and prerequisites. Separate parallel work and tasks without confirmed dates.'],
  ['project','تقدير تكلفة محدودة','Estimate scoped cost','قسّم [الخطة] إلى تكلفة مرة واحدة واشتراك شهري. اكتب مصادر الأسعار و«غير معروف» حيث لا تتوفر، واعرض افتراضات الإجمالي.','Split [plan] into one-time and monthly costs. Include price sources and “unknown” where needed, plus the total’s assumptions.'],
  ['project','سجل قرار','Draft a decision record','وثّق قرار [القرار] والبدائل التي دُرست وسبب الترجيح وتاريخ إعادة التقييم. ضع الدليل بجوار كل مفاضلة.','Record [decision], options considered, rationale and review date. Attach evidence to each trade-off.'],
  ['project','خطة إعادة نشر','Outline a rollback','لـ[التغيير] حدّد معيار الفشل، النسخة المعروفة، اختبار الاستعادة، ومن يملك القرار. حافظ على البيانات أثناء التراجع.','For [change], state the failure threshold, known-good version, recovery test and decision owner. Preserve data through rollback.'],
  ['project','تقرير تقدم واقعي','Write a progress update','حوّل [حالة المهام] إلى تقرير يذكر المكتمل مع دليل، والعالق مع سببه، والقرار المطلوب وتاريخه إذا كان مؤكدًا.','Turn [task states] into a progress update with evidence for completed work, reasons for blockers and a dated decision if confirmed.'],
  ['project','تقليل النطاق','Trim a project scope','رتّب [المطالب] إلى ضرورية وممكنة التأجيل. اقترح نسخة تحقق [الهدف] وحدّد اختبار قبول قبل توسيع النطاق.','Group [requirements] into essential and deferrable. Propose the smallest version that meets [goal] and an acceptance test before expanding.'],
  ['project','مخطط وقت واقعي','Plan with uncertain dates','وزّع [المهام] على [المدة المتاحة] بحسب الاعتماديات. اذكر المواعيد الثابتة واترك التقديرات بنطاقات أو شروط.','Order [tasks] within [available time] by dependency. Separate fixed dates and express estimates as ranges or conditions.'],
  ['project','اختيار أداة للمهمة','Select a tool for a project','قارن [الأدوات] على [المهمة] والميزانية والمنصة. ميّز بين معلومات الخطة الموثقة والاستنتاج من الوصف.','Compare [tools] for [task], budget and platform. Distinguish verified plan information from inference about suitability.'],
  ['project','احتياجات تسليم','Write handoff requirements','أعد تسليم [المشروع] لشخص جديد. اذكر المدخلات ومكان المخرجات وخطوة تشغيل واحدة واختبار القبول.','Prepare [project] for a new owner. List inputs, output location, one run step and an acceptance test.'],
  ['project','مراجعة بعد التسليم','Run a project retrospective','استخلص من [سجل المشروع] قرارًا نجح وعائقًا قابلًا للتغيير وتجربة صغيرة للمرة القادمة. اربط الملاحظات بوقائع السجل.','From [project record], extract one successful decision, one fixable obstacle and one small next experiment. Tie each point to recorded facts.'],
  ['automation','تجنب الازدواج عند إعادة المحاولة','Design safe retries','لـ[المسار] حدّد حدث إعادة المحاولة ومفتاحًا ثابتًا يمنع التكرار. اكتب اختبار مهلة ينتهي دون تكرار الأثر.','For [workflow], identify the retry event and a stable deduplication key. Write a timeout test that cannot duplicate the side effect.'],
  ['automation','مراجعة بشرية','Add a review gate','ارسم مسار [المهمة] من المسودة إلى الموافقة. وضّح من يراجع، وما يظهر له، وكيف يُرفض الناتج دون نشر.','Map [task] from draft to approval. Specify who reviews what and how to reject output before publishing.'],
  ['automation','إدخال ناقص','Handle missing input','عرّف الحقول اللازمة في [المدخل]. اكتب مسارًا للمفقود وآخر للصالح، وحدّد كيف يظهر في السجل دون كشف بيانات شخصية.','Define required fields in [input]. Provide valid and missing-data paths and what to log without exposing personal data.'],
  ['automation','تصميم محدد المعدل','Plan rate limits','صمّم تشغيل [المهمة] باحترام [حد المزود]. اقترح حد التوازي وتراجعًا بعد الرفض ومؤشرًا لإيقاف المحاولات.','Schedule [job] under [provider limits]. Propose concurrency, backoff after rejection and a stop condition.'],
  ['automation','فحص روابط دوري','Plan a link review','اقترح فحصًا دوريًا لـ[الروابط العامة] بأسلوب قراءة محدود. صنّف إعادة التوجيه والمهلة والرابط المعطل، وأرسل النتائج للمراجعة.','Plan bounded read-only checks for [public links]. Classify redirects, timeouts and broken links, and queue findings for review.'],
  ['automation','خطة تجربة بجداول تركيبية','Test with synthetic records','أنشئ حالات تركيبية لمسار [المدخل إلى المخرج] تشمل التكرار وسجلًا ناقصًا وقيماً حدية. حدّد أثر كل حالة.','Create synthetic cases for [input-to-output] including a duplicate, an incomplete record and a boundary. Describe each expected effect.'],
  ['automation','تنبيه قابل للتصرف','Write an actionable alert','صغ تنبيهًا لـ[العطل] يذكر السبب المحتمل والأثر ورابط السجل وخطوة تحقق آمنة. لا تكرر التنبيه عند استمرار نفس الحالة.','Draft an alert for [failure] with likely cause, impact, log link and safe check. Avoid repeated alerts for an unchanged incident.'],
  ['automation','تقارير مراجعة تغير المحتوى','Compare source snapshots','قارن [لقطتين نصيتين] من مصدر موثوق. فصّل الحقول المتغيرة وحدد ما يحتاج مراجعة قبل تحديث أي بيانات.','Compare [two text snapshots] from a trusted source. List changed fields and what needs review before touching published data.'],
  ['automation','تعريف خطوة قابلة لإعادة الاستخدام','Specify a reusable step','اكتب عقدًا لخطوة [الخطوة] يحدد نوع المدخل والمخرج والأخطاء المسموح بها والمثال الأدنى الصالح للتشغيل.','Write a contract for [step] covering inputs, outputs, expected errors and a minimal valid example.'],
  ['automation','مسار تسليم التقارير','Design report delivery','صمّم مسار إرسال [التقرير] مع معاينة، إخفاق آمن، ونسخة محفوظة. حدّد صاحب الإذن بالضغط على الإرسال.','Design [report] delivery with preview, safe failure and an archive. Specify who is allowed to trigger sending.'],
  ['privacy','تنقيح مستند قبل رفعه','Redact a document for review','حدّد الحقول التي يجب إزالتها من [نوع المستند] قبل [المهمة]. اقترح بدائل تركيبية تحافظ على شكل البيانات.','List fields to remove from [document type] before [task]. Suggest synthetic substitutes that preserve the structure.'],
  ['privacy','مقارنة تشغيل محلي وسحابي','Compare local and hosted processing','قارن [الخيارين] في مكان المعالجة والحفظ والتكلفة والتوافق. اذكر المصدر وتاريخ التحقق أو اكتب «لا دليل».','Compare [options] by processing location, retention, cost and compatibility. Cite a dated source or write “no evidence”.'],
  ['privacy','مراجعة الشروط','Summarize retention terms','من [نص السياسة] استخرج مدة الاحتفاظ ومن يستطيع الوصول والحذف. استشهد بالبند وفرّق بين الإعداد الافتراضي والمختار.','From [policy extract], record retention, access and deletion. Cite the clause and separate the default from optional settings.'],
  ['privacy','اختبار فصل بيانات محلي','Review project data isolation','لـ[الميزة] اكتب اختبارًا محليًا بحسابَي تجربة يثبت أن الملاحظات المحفوظة لكل حساب لا تظهر للآخر. حدّد خطوة إزالة بيانات الاختبار.','For [feature], write a local two-account test that checks notes are isolated. Include cleanup of the test records.'],
  ['privacy','تحقق من تجنب البيانات الزائدة','Minimize a form','راجع [الحقول] لتحديد اللازم لتنفيذ [الغرض]. اصنف الحقول إلى مطلوبة واختيارية وقابلة للإزالة مع تفسير الاستخدام.','Review [fields] against [purpose]. Mark required, optional and removable fields and justify each collection.'],
  ['privacy','تصدير آمن','Review an export boundary','افحص [صيغة التصدير] وحدد الحقول التي يجوز مشاركتها والحقول الخاصة. أعط مثالين واختبارًا يمنع تسريب حقل ملاحظات.','Inspect [export format] and separate shareable fields from private ones. Give two examples and a note-exclusion test.'],
  ['privacy','استعمال نموذج بلا خدمة خارجية','Plan local inference consent','حدّد ما سينزله [النموذج] وما ستحتفظ به الجلسة. اكتب نص موافقة يوضح حجم الملفات وطريقة الإلغاء وإزالة التخزين.','List what [model] downloads and what the session retains. Write consent copy covering size, cancellation and cache removal.'],
  ['privacy','تحقق من رابط مصدر','Check a source link','افحص [الرابط] من ناحية النطاق والجهة والتاريخ. اشرح ما الذي يثبته المصدر فعلًا وما يحتاج مرجعًا مستقلًا.','Check [link] for domain, publisher and date. Explain what it actually establishes and what needs a separate source.'],
  ['privacy','مراجعة جمع التحليلات','Review analytics scope','صنّف [أحداث القياس] بحسب الغرض والحاجة ومدة الحفظ. اقترح قياسًا إحصائيًا محليًا بدل معرف زائر عندما يفي بالغرض.','Classify [analytics events] by purpose, necessity and retention. Prefer local aggregate counts where they satisfy the goal.'],
  ['privacy','إبلاغ عن معلومة خاطئة','Report a catalog correction','اكتب بلاغًا عن [المعلومة] يضم النص الحالي، تصحيحًا مقترحًا، وتاريخًا ومصدرًا رسميًا. احذف أي بيانات حساب غير لازمة.','Report [claim] with the current text, proposed correction, date and official source. Omit account details that are unnecessary.'],
  ['study','اختبار الفهم من دليل بصري','Test diagram comprehension','حوّل [الرسم] إلى سؤال تسمية وسؤال يطلب تفسير العلاقة بين جزأين. احتفظ بمفتاح الإجابة منفصلًا.','Turn [diagram] into a labeling question and a question about how two parts relate. Keep the answer key separate.'],
  ['data','مقارنة نتائج تجربة','Compare trial outcomes','من [نتائج التجربة] احسب الفرق المطلق مع وحدته، وقارن ظروف كل مجموعة، واذكر أثر القيم الناقصة على الاستنتاج.','From [trial results], compute the absolute difference with its unit, compare conditions, and explain how missing values affect interpretation.'],
  ['content','اختيار طول مناسب للنص','Adjust text for a channel','حوّل [النص] إلى نسخة ملائمة لـ[القناة] ضمن [الحد]. احتفظ بالمعلومة الجوهرية وتحقق من عدد الكلمات قبل الإرسال.','Adapt [text] to [channel] within [limit]. Retain the essential claim and check the word count before sending.'],
  ['project','احتياطي للمخاطر','Draft a risk register','أعد سجلًا لـ[المشروع] يربط كل خطر بإشارة مبكرة وتدبير ومسؤول. اذكر الافتراضات بدل اختراع نسب وقوع.','Build a risk register for [project] with a trigger, mitigation and owner per risk. State assumptions without inventing probabilities.']
].map(([key, ...prompt]) => [...categories[key], ...prompt]);

export const promptVariables = text => [...new Set(text.match(/\[[^\]\n]+\]/g) || [])];
export function applyVariables(template, values) {
  return template.replace(/\[[^\]\n]+\]/g, token => values.get(token)?.trim() || token);
}

export function promptWarnings(text) {
  const units = new Map();
  const normalized = text.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
  const limits = /(?:\b(?:exactly|at most|no more than)\s+(\d+)\s+(words?|lines?|paragraphs?)\b)|(?:(\d+)\s+(كلمة|كلمات|سطور|أسطر|سطر|فقرات|فقرة))(?!\p{L})/giu;
  const translated = { كلمة: 'word', كلمات: 'word', سطر: 'line', سطور: 'line', أسطر: 'line', فقرة: 'paragraph', فقرات: 'paragraph' };
  for (const [, english, englishUnit, arabic, arabicUnit] of normalized.matchAll(limits)) {
    const unit = englishUnit?.toLowerCase().replace(/s$/, '') || translated[arabicUnit];
    if (!units.has(unit)) units.set(unit, new Set());
    units.get(unit).add(Number(english || arabic));
  }
  return { variables: promptVariables(text).length, differingLimits: [...units.values()].some(values => values.size > 1) };
}
