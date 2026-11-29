'use strict';

// Bilingual editorial material. Product claims have a provider source; activities are Atlas originals.
window.AtlasGuides = (() => {
  const progressKey = 'atlasGuideProgress';
  const locale = pair => t(...pair);
  const sources = {
    education: 'https://docs.github.com/en/education/about-github-education/github-education-for-students/apply-to-github-education-as-a-student',
    pack: 'https://education.github.com/pack',
    canva: 'https://www.canva.com/education/eligibility-guidelines/',
    classroom: 'https://www.canva.com/education/students/',
    gemini: 'https://support.google.com/gemini/answer/13575153',
    geminiPrivacy: 'https://support.google.com/gemini/answer/13594961',
    notebook: 'https://support.google.com/gemininotebook/answer/16261963',
    voice: 'https://elevenlabs.io/docs/overview/models',
    translate: 'https://support.google.com/translate/answer/6142474',
    offline: 'https://support.google.com/translate/answer/6142473',
    openai: 'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance',
    retention: 'https://help.openai.com/en/articles/8983778-chat-and-file-retention-in-chatgpt',
    guidance: 'https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research'
  };
  const pages = {
    audiences: ['مسارات حسب الفئة', 'Guides by audience'], academy: ['أكاديمية أطلس', 'Atlas Academy'],
    workflows: ['مسارات العمل', 'Atlas Workflows'], arabic: ['أطلس بالعربية', 'Atlas Arabic'],
    deals: ['العروض التعليمية', 'Education offers'], privacy: ['دليل الخصوصية', 'Privacy guide'],
    help: ['المساعدة وسياسات أطلس', 'Help and Atlas policies']
  };
  const paths = [
    {
      id: 'students', people: ['الطلاب', 'Students'], task: ['حوّل فصلًا إلى اختبار مراجعة', 'Turn a chapter into a practice quiz'],
      aids: ['notebooklm','quizlet'], minutes: 15,
      why: ['الرجوع إلى فقرة من الكتاب يكشف الفجوة بين حفظ الجملة وفهم الفكرة.', 'Locating an answer in the chapter distinguishes recall from understanding.'],
      prep: ['اختر فقرة تملك حق استخدامها، واكتب منها ثلاث أفكار مع أرقام الصفحات.', 'Choose a passage you may use and write three ideas with page references.'],
      prompt: ['من [الفقرة] اكتب سؤال تذكّر وسؤال تطبيق وسؤال مقارنة. ضع الحلول في نهاية منفصلة وأشر إلى الجملة التي تدعم كل حل.', 'Using [passage], write one recall, one application and one comparison question. Put the answers at the end with the sentence supporting each answer.'],
      check: ['أجب قبل كشف الحلول. ارجع إلى الصفحة وصحح كل إجابة مع سبب التصحيح.', 'Answer before opening the key. Find the page and explain each correction.']
    }, {
      id: 'teachers', people: ['المعلمون', 'Teachers'], task: ['صمّم تذكرة خروج من الدرس', 'Design an exit ticket'],
      aids: ['magicschool','canva'], minutes: 15,
      why: ['سؤال قصير مرتبط بهدف واحد يعطي دليلًا واضحًا على فهم الطلاب.', 'A short question tied to one objective makes learning evidence easier to interpret.'],
      prep: ['اكتب فعلًا قابلًا للملاحظة يعبّر عن هدف الدرس واختر خطأً شائعًا.', 'Write one observable objective and identify a common mistake.'],
      prompt: ['أنشئ تذكرة خروج عن [الهدف] للصف [الصف]. أضف سؤالًا يكشف [الفهم الخاطئ]، وإجابة مقبولة، وتغذية راجعة من جملة واحدة.', 'Build an exit ticket for [objective] in [grade]. Include a question exposing [misconception], an acceptable answer, and a one-sentence response to the mistake.'],
      check: ['حل التذكرة بنفسك وراجع صياغتها مع المنهج. استخدم مثالًا منزوع الأسماء.', 'Complete the ticket yourself, check it against the curriculum, and use an example without student names.']
    }, {
      id: 'developers', people: ['المبرمجون', 'Programmers'], task: ['اختبر دالة قبل دمج تعديل', 'Test a function before merging a change'],
      aids: ['github-copilot','cursor'], minutes: 20,
      why: ['تحديد النتيجة المتوقعة مقدمًا يكشف الأخطاء حتى عندما يبدو الكود مقنعًا.', 'Expected outputs catch errors even when the code looks plausible.'],
      prep: ['اكتب دالة لحساب المتوسط وحدد كيف تتصرف مع قائمة فارغة.', 'Write an averaging function and decide how it should handle an empty list.'],
      prompt: ['لدالة [الوصف] اقترح ثلاث حالات اختبار، منها مدخل فارغ وأرقام سالبة. اعرض المدخل والنتيجة المتوقعة والسبب قبل اقتراح الكود.', 'For [function contract], propose three tests including empty input and negative numbers. Give input, expected output and reasoning before suggesting code.'],
      check: ['شغّل الحالات محليًا، ثم أضف حالة لم يقترحها المساعد.', 'Run the tests locally and add one case the assistant missed.']
    }, {
      id: 'designers', people: ['المصممون', 'Designers'], task: ['صمّم ملصقًا مقروءًا على الهاتف', 'Design a mobile-readable poster'],
      aids: ['canva','figma'], minutes: 20,
      why: ['تجربة الملصق بحجمه الحقيقي تكشف مشكلات القراءة والتسلسل البصري.', 'Viewing the poster at its real size reveals legibility and hierarchy problems.'],
      prep: ['حدّد عنوانًا وموعدًا وفعلًا واحدًا تريد من القارئ القيام به.', 'Choose a headline, a date and one action for your reader.'],
      prompt: ['اقترح ترتيبين لعناصر ملصق عن [المناسبة]، وبيّن أين يذهب العنوان والموعد وزر الإجراء في كل ترتيب.', 'Suggest two layouts for a poster about [event]. Specify the positions of the headline, date and call to action in each.'],
      check: ['اعرض التصميم على هاتف فعلي واسأل قارئًا عن الموعد والإجراء التالي.', 'Show it on a phone and ask a reader to identify the date and next action.']
    }, {
      id: 'researchers', people: ['الباحثون', 'Researchers'], task: ['ابنِ جدول أدلة من ورقتين', 'Build an evidence table from two papers'],
      aids: ['semantic-scholar','elicit'], minutes: 30,
      why: ['حجم العينة وطريقة القياس يوضحان حدود المقارنة بين نتيجتين.', 'Sample size and measurement method reveal limits when comparing findings.'],
      prep: ['حدّد سؤالًا واحدًا واختر ورقتين يمكنك قراءة نصيهما أو ملخصيهما.', 'Write one question and select two papers whose text or abstracts you can inspect.'],
      prompt: ['اقرأ [المقتطفين] وسجّل لكل دراسة العينة وطريقة القياس والنتيجة والقيود. اكتب «غير مذكور» عندما تغيب المعلومة.', 'Read [two excerpts]. Record each sample, measure, result and limitation. Mark missing information as “not reported”.'],
      check: ['افتح المصدر الأصلي واقرأ الجدول الذي وردت فيه النتيجة، ثم احفظ الرابط.', 'Open each original, check the table reporting the result, and save its link.']
    }, {
      id: 'business', people: ['أصحاب المشاريع', 'Business owners'], task: ['اختبر وضوح وصف منتج', 'Test the clarity of a product description'],
      aids: ['chatgpt','canva'], minutes: 15,
      why: ['فصل مواصفات المنتج عن افتراضاتك يساعد العميل على اتخاذ قرار واعٍ.', 'Separating verified features from assumptions makes a product description easier to trust.'],
      prep: ['اكتب ثلاث خصائص حقيقية لمنتجك وسؤالًا شائعًا يطرحه العملاء.', 'Write three real features and one question customers often ask.'],
      prompt: ['اكتب وصفًا في 50 كلمة لمنتج [الخصائص]. أجب عن [السؤال]، واذكر ما يحتاج إلى استيضاح من صاحب المشروع.', 'Write a 50-word product description using [features]. Answer [customer question] and flag details the owner needs to supply.'],
      check: ['طابق كل ادعاء مع مواصفاتك واقرأ النص من دون صور لتتأكد من وضوحه.', 'Check every claim against your specs and read the text without images.']
    }, {
      id: 'creators', people: ['صنّاع المحتوى', 'Content creators'], task: ['اكتب لوحة مشاهد لمقطع قصير', 'Storyboard a short video'],
      aids: ['canva','descript'], minutes: 20,
      why: ['التخطيط لكل لقطة قبل التسجيل يوفر إعادة تصوير المشاهد غير الواضحة.', 'Planning each shot before recording reduces avoidable retakes.'],
      prep: ['اختر فكرة يمكن شرحها بثلاث لقطات واكتب الحقيقة التي يحملها المقطع.', 'Choose an idea that fits three shots and write the fact viewers should learn.'],
      prompt: ['حوّل [الفكرة] إلى ثلاث لقطات في 30 ثانية. لكل لقطة اقترح صورة ونصًا ظاهرًا وتعليقًا يُقرأ بصوت عالٍ.', 'Turn [idea] into three shots over 30 seconds. For each, suggest a visual, a caption and a line of narration.'],
      check: ['اقرأ التعليق مع مؤقت، ثم شاهد المقطع صامتًا وتأكد أن المعنى ما زال واضحًا.', 'Time the narration, then watch without sound to check the meaning still comes through.']
    }, {
      id: 'marketers', people: ['المسوّقون', 'Marketers'], task: ['قارن نسختين من عنوان حملة', 'Compare two campaign headlines'],
      aids: ['copy-ai','chatgpt'], minutes: 15,
      why: ['تغيير عنصر واحد يجعل تفسير نتيجة التجربة أسهل.', 'Changing one element makes a test result easier to interpret.'],
      prep: ['حدّد جمهورًا بعينه وفائدة يمكن إثباتها ومؤشر نجاح واحدًا.', 'Specify the audience, a verifiable benefit, and one success measure.'],
      prompt: ['اكتب عنوانين عن [الفائدة] لجمهور [الفئة]. غيّر صياغة الفعل فقط، وحافظ على طول متقارب، ثم اشرح الفرق.', 'Write two headlines for [audience] about [benefit]. Vary only the action verb, keep lengths similar, and explain the difference.'],
      check: ['تحقق من ثبات العرض والصورة. سجّل النتيجة فقط بعد جمع مشاهدات فعلية.', 'Keep the image and offer fixed. Record outcomes only after collecting actual observations.']
    }, {
      id: 'employees', people: ['الموظفون', 'Employees'], task: ['حوّل ملاحظات اجتماع إلى متابعة', 'Turn meeting notes into follow-ups'],
      aids: ['notion-ai','taskade'], minutes: 10,
      why: ['ربط كل إجراء بدليل من المحضر يمنع إسناد أعمال لم يتفق عليها أحد.', 'Tracing each action to the notes prevents invented commitments.'],
      prep: ['اكتب ملاحظات تدريبية بثلاث جمل. استخدم «الفريق أ» و«الفريق ب».', 'Write three sample meeting notes using “Team A” and “Team B”.'],
      prompt: ['استخرج من [الملاحظات] جدولًا من المهمة والمسؤول والموعد والجملة الداعمة. اترك المسؤول أو الموعد فارغًا إن غاب.', 'Extract a table of action, owner, due date and supporting sentence from [notes]. Leave an unspecified owner or date blank.'],
      check: ['راجع العبارات التي تصف اقتراحًا وافصلها عن القرارات التي تم الاتفاق عليها.', 'Distinguish suggestions in the source notes from agreed decisions.']
    }, {
      id: 'languages', people: ['متعلّمو اللغات', 'Language learners'], task: ['تدرّب على حوار من ست جمل', 'Practise a six-line dialogue'],
      aids: ['google-translate','duolingo'], minutes: 10,
      why: ['تغيير عبارة في سياق مألوف يبيّن أين يمكن استخدام المفردة الجديدة.', 'Changing a phrase in a familiar context helps you see where a word fits.'],
      prep: ['اختر موقفًا مألوفًا مثل طلب الاتجاهات، وحدد ثلاث كلمات تريد استعمالها.', 'Choose a situation such as asking for directions and list three words to practise.'],
      prompt: ['اكتب حوارًا من ست جمل بمستوى [المستوى] عن [الموقف] يتضمن [الكلمات]. اعرض ترجمة بعد الحوار، واقترح سؤال متابعة.', 'Write a six-line dialogue at [level] about [situation] using [words]. Give a translation after the dialogue and a follow-up question.'],
      check: ['غطِّ الترجمة وأدِّ الدورين بصوتك. بدّل المكان وأعد الحوار من الذاكرة.', 'Cover the translation and perform both roles. Change the location and repeat from memory.']
    }, {
      id: 'freelancers', people: ['المستقلون', 'Freelancers'], task: ['حدّد نطاق مشروع قبل التسعير', 'Define project scope before pricing'],
      aids: ['claude','notion-ai'], minutes: 20,
      why: ['تحديد التسليمات ومعايير القبول يوضح ما يتوقعه الطرفان عند نهاية العمل.', 'Deliverables and acceptance criteria give both sides a clear definition of done.'],
      prep: ['اكتب موجزًا تجريبيًا من سطرين من دون أسماء العملاء أو ميزانياتهم.', 'Write a two-line sample brief without client names or private budgets.'],
      prompt: ['من [الموجز] استخرج التسليمات وأسئلة الاستيضاح ومعيار قبول لكل تسليم. حدّد البنود التي تحتاج موافقة قبل الالتزام بها.', 'From [brief], extract deliverables, clarification questions and an acceptance criterion for each. Identify points to confirm before committing.'],
      check: ['حوّل عبارة مبهمة مثل «تصميم حديث» إلى شرط يمكن فحصه عند التسليم.', 'Replace a vague phrase such as “modern design” with an observable acceptance check.']
    }, {
      id: 'games', people: ['مطوّرو الألعاب', 'Game developers'], task: ['اختبر مستوى لعبة على الورق', 'Play-test a level on paper'],
      aids: ['figma','github-copilot'], minutes: 25,
      why: ['تجربة قواعد المستوى قبل بناء الرسومات تكشف إن كان الفوز ممكنًا ومفهومًا.', 'Trying the rules before producing art reveals whether the level is solvable and clear.'],
      prep: ['ارسم شبكة 4 × 4 واختر نقطة بداية وهدفًا وثلاث عقبات.', 'Draw a 4 × 4 grid, a start, a goal and three obstacles.'],
      prompt: ['صف مستوى أحجية من [القواعد]. أعطِ شرط فوز واضحًا، ثم اقترح حالة اختبار قد تجعل الهدف غير قابل للوصول.', 'Describe a puzzle level from [rules]. Give a clear win condition and a test case that could make the goal unreachable.'],
      check: ['العب المستوى مرة بالقواعد العادية ومرة بحالة الاختبار، ثم سجّل مسار الفوز.', 'Play the regular level and the edge case, then record a valid route to the goal.']
    }
  ];
  const lessons = [
    {
      id: 'brief', level: ['مبتدئ', 'Beginner'], title: ['اكتب طلبًا يمكن اختباره', 'Write a testable prompt'],
      core: ['حدّد المدخل والجمهور وشكل التسليم. قيد قابل للفحص مثل «ثلاث نقاط تدعمها أمثلة من الفقرة» يسهّل مراجعة النتيجة.', 'Specify the input, audience and format. A testable requirement such as “three points supported by examples from the passage” makes review easier.'],
      exercise: ['أعد كتابة «اشرح الفضاء» لطفل يقرأ عن أطوار القمر للمرة الأولى. حدّد طول الإجابة وكيف ستختبر فهمه.', 'Rewrite “Explain space” for a child reading about lunar phases for the first time. Specify a length and a way to check understanding.'],
      question: ['أي إضافة تجعل الطلب أسهل للتحقق؟', 'Which addition makes the request easier to verify?'],
      answers: [['اجعل الإجابة مدهشة', 'Make the answer impressive'],['أعطِ مثالين من الفقرة مع رقم السطر', 'Give two examples from the passage with line numbers'],['اكتب أطول إجابة ممكنة', 'Make it as long as possible']],
      correct: 1, reason: ['يمكنك الرجوع إلى السطرين ومطابقة المثالين مع الأصل.', 'You can locate both lines and check each example against the original.']
    }, {
      id: 'evidence', level: ['مبتدئ', 'Beginner'], title: ['افحص مرجعًا قبل الاستشهاد به', 'Verify a reference before citing it'],
      core: ['ابدأ بالادعاء الذي تنوي استخدامه. افتح المرجع وتحقق من المؤلف والتاريخ والجدول أو الفقرة التي تسند الادعاء.', 'Start with the claim you plan to use. Open the source, check the author and date, and locate the passage or table supporting the claim.'],
      exercise: ['ادعاء التدريب «برنامج Canva Education مجاني لطلبة المدارس المؤهلة». افتح شروط Canva في العروض التعليمية واعثر على شرط وصول الطالب.', 'Practice claim: “Canva Education is free for eligible school students.” Open Canva’s conditions in Education offers and find the student access requirement.'],
      question: ['وجدت رابط الدراسة لكنه يناقش فئة عمرية مختلفة. ماذا تسجّل؟', 'The paper exists but studies a different age group. How should you record it?'],
      answers: [['الدليل يخص الفئة التي درستها الورقة', 'The evidence applies to the group actually studied'],['كل الفئات تعطي النتيجة نفسها', 'Every age group will have the same result'],['وجود الرابط يكفي لإثبات الادعاء', 'The existence of a link proves the claim']],
      correct: 0, reason: ['نطاق الدراسة جزء من النتيجة. توسيعه يحتاج دليلًا إضافيًا.', 'The study population defines the scope of the result. Extending that scope requires more evidence.']
    }, {
      id: 'minimize', level: ['مبتدئ', 'Beginner'], title: ['جهّز عينة مناسبة للمشاركة', 'Prepare a shareable sample'],
      core: ['قبل رفع ملف إلى خدمة خارجية، حدد الغرض ثم احذف الأعمدة والسطور التي لا يحتاجها. قد تُعرّف التفاصيل النادرة شخصًا حتى بعد إزالة اسمه.', 'Before sharing a file, define your purpose and remove unnecessary fields and rows. Rare details may identify someone even after names are removed.'],
      exercise: ['تريد تجربة رسم بياني للحضور. أنشئ جدولًا تدريبيًا فيه «الأسبوع» و«عدد الحاضرين» واستخدم أعدادًا تدريبية صريحة.', 'To practise charting attendance, create a sample table with only “week” and “number present” and label the invented exercise counts clearly.'],
      question: ['ماذا يكفي لتجربة رسم مجموع الحضور أسبوعيًا؟', 'What is sufficient to practise graphing a weekly attendance total?'],
      answers: [['أسماء الطلاب وأوقات وصولهم', 'Student names and arrival times'],['نسخة من سجل المدرسة', 'A copy of the school register'],['أرقام أسابيع ومجاميع تدريبية', 'Week numbers and sample totals']],
      correct: 2, reason: ['رسم المجموع يحتاج إلى أسبوع وقيمة. تفي العينة التدريبية بالغرض.', 'The chart needs a week and a value. Sample totals meet the purpose.']
    }, {
      id: 'grounding', level: ['متقدم', 'Advanced'], title: ['ميّز بين الاستنتاج والنص الأصلي', 'Distinguish inference from the source'],
      core: ['قسّم الإجابة إلى ادعاءات صغيرة. اربط كل ادعاء بدليل، وسجّل الاستنتاجات والأسئلة المفتوحة في عمودين منفصلين.', 'Split an answer into individual claims. Link each to evidence, then keep inferences and open questions in separate columns.'],
      exercise: ['نص التدريب «فتحت المكتبة ساعة إضافية يوم الثلاثاء. دخلها اثنا عشر قارئًا في تلك الساعة». حدّد ما يثبته النص وما يلزم لمعرفة أثر التمديد الأسبوعي.', 'Exercise text: “The library stayed open an extra hour on Tuesday. Twelve readers entered in that hour.” Separate what it establishes from what you would need to judge a weekly extension.'],
      question: ['أي ادعاء يثبته النص مباشرة؟', 'Which claim is directly supported by the exercise text?'],
      answers: [['التمديد يرفع الحضور كل أسبوع', 'Longer hours increase attendance every week'],['دخل 12 قارئًا خلال الساعة الإضافية يوم الثلاثاء', 'Twelve readers entered during Tuesday’s extra hour'],['كل من دخل كان قارئًا جديدًا', 'Everyone who entered was a new reader']],
      correct: 1, reason: ['النص يعطي ملاحظة ليوم واحد. تقييم الأثر يتطلب مقارنة وأيامًا إضافية.', 'The passage reports one observation. Estimating an effect requires a comparison and additional days.']
    }, {
      id: 'evaluation', level: ['متقدم', 'Advanced'], title: ['صمّم مقارنة قابلة للتكرار', 'Design a repeatable evaluation'],
      core: ['ثبّت المدخل وإصدار الأداة وطول المخرج المطلوب. دوّن معيارًا قبل التشغيل، واحفظ النتيجة الخام والتاريخ. المثال الواحد يصف أداء المهمة التي جربتها.', 'Fix the input, tool version and output length. Choose a criterion in advance, then record the raw output and date. A single case describes performance on that task.'],
      exercise: ['اطلب ملخصين للفقرة نفسها. قبل قراءتهما اكتب حقيقتين مطلوبتين وحدًّا للطول، ثم عدّ الحقائق الموجودة وراجع أي معلومات مضافة.', 'Request two summaries of the same passage. Before reading them, write two required facts and a length limit. Count fact coverage and check for added claims.'],
      question: ['ما التغيير الذي يجعل مقارنة الملخصين أعدل؟', 'Which change makes a summary comparison fairer?'],
      answers: [['نص مصدر واحد ومعيار تقييم محدد سلفًا', 'The same source text and a predefined criterion'],['نصان مختلفان بالموضوع نفسه', 'Two different texts on the same topic'],['تغيير المعيار بعد معرفة اسم الأداة', 'Changing the criterion after seeing the tool name']],
      correct: 0, reason: ['ثبات النص والمعيار يساعد على عزل أثر الاختلاف بين المخرجين.', 'A fixed input and criterion help isolate differences between the outputs.']
    }, {
      id: 'handoff', level: ['متقدم', 'Advanced'], title: ['تتبّع الأخطاء بين خطوات العمل', 'Track errors across workflow steps'],
      core: ['عرّف مدخل كل خطوة ومخرجها وشرط قبولها. إذا فقد الملخص نسبة أو وحدة قياس، تفقدها أيضًا الشرائح المبنية عليه.', 'Define the input, output and acceptance check for each step. Slides built from a summary inherit missing units and misquoted percentages.'],
      exercise: ['حوّل «زاد عدد الحاضرين من 40 إلى 50» إلى ملخص ثم شريحة. احسب بنفسك الفرق المطلق والزيادة النسبية قبل قبول عنوان الشريحة.', 'Turn “attendance rose from 40 to 50” into a summary and slide. Calculate the absolute and relative change before accepting the headline.'],
      question: ['زاد العدد من 40 إلى 50. أي وصف يمر بفحص الوحدات؟', 'A count rises from 40 to 50. Which description passes the units check?'],
      answers: [['زيادة قدرها 10%', 'A 10% increase'],['زيادة قدرها 50 فردًا', 'An increase of 50 people'],['زيادة قدرها 10 أفراد، أي 25% من قيمة البداية', '10 more people, or 25% of the starting count']],
      correct: 2, reason: ['الفرق 10. وبقسمة 10 على 40 نحصل على 0.25.', 'The difference is 10. Dividing 10 by the initial 40 gives 0.25.']
    }
  ];
  const lessonIds = new Set(lessons.map(lesson => lesson.id));
  const stepIds = new Set(paths.flatMap(path => [0,1,2].map(index => path.id + '.' + index)));

  function progress() {
    let raw;
    try { raw = JSON.parse(preferences.get(progressKey)); } catch { /* Use empty progress. */ }
    const valid = (list, ids) => Array.isArray(list) ? [...new Set(list.filter(id => ids.has(id)))] : [];
    return {lessons: valid(raw?.lessons, lessonIds), steps: valid(raw?.steps, stepIds)};
  }
  function mark(group, id, done) {
    const state = progress();
    const changed = new Set(state[group]);
    if (done) changed.add(id);
    else changed.delete(id);
    state[group] = [...changed];
    preferences.set(progressKey, JSON.stringify(state));
    return progress()[group].includes(id) === done;
  }
  function section(title, ...children) {
    const card = el('section');
    card.className = 'profile-section';
    card.append(el('h3', title), ...children);
    return card;
  }
  function external(caption, url) {
    const a = el('a', caption);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }
  function linkRow(...children) {
    const row = el('div');
    row.className = 'profile-links';
    row.append(...children);
    return row;
  }
  function toolLinks(ids) {
    return linkRow(...ids.flatMap(id => {
      const entry = tools.find(tool => tool.id === id);
      return entry ? [button(entry.name, () => details(entry))] : [];
    }));
  }
  function namedSelect(title, entries, selected) {
    const label = el('label', title);
    const select = el('select');
    for (const [id, caption] of entries) select.add(new Option(caption, id));
    select.value = selected;
    label.append(document.createTextNode(' '), select);
    return {label, select};
  }
  function live() {
    const node = el('p');
    node.setAttribute('role', 'status');
    return node;
  }
  function promptEditor(value) {
    const editor = el('textarea');
    editor.value = value;
    editor.rows = 4;
    editor.maxLength = 4000;
    editor.style.width = '100%';
    editor.setAttribute('aria-label', t('النص القابل للتعديل', 'Editable prompt'));
    const status = live();
    const copy = button(t('نسخ النص', 'Copy text'), async () => {
      try {
        await navigator.clipboard.writeText(editor.value);
        status.textContent = t('تم نسخ النص.', 'Text copied.');
      } catch {
        editor.focus();
        editor.select();
        status.textContent = t('حددنا النص. استخدم أمر النسخ في جهازك.', 'Text selected. Use the copy command on your device.');
      }
    });
    return section(t('أمر جرّبه بصياغتك', 'A prompt to adapt'), editor, copy, status);
  }
  function pathBody(workflow, selectedId) {
    const initial = paths.some(path => path.id === selectedId) ? selectedId : paths[0].id;
    const picker = namedSelect(workflow ? t('اختر المهمة', 'Choose a task') : t('لمن هذا المسار؟', 'Who is this guide for?'),
      paths.map(path => [path.id, locale(workflow ? path.task : path.people)]), initial);
    const body = el('div');
    const draw = () => {
      const path = paths.find(item => item.id === picker.select.value);
      const title = el('h3', locale(path.task));
      const readout = live();
      const inputs = [];
      const progressText = () => {
        const n = inputs.filter(input => input.checked).length;
        readout.textContent = t('الخطوات المكتملة ', 'Completed steps ') + n + ' / 3';
      };
      const checklist = el('ol');
      const steps = [
        [locale(path.prep), t('التجهيز', 'Prepare')],
        [locale(path.prompt), t('المسودة', 'Draft')],
        [locale(path.check), t('المراجعة', 'Review')]
      ];
      const current = progress();
      steps.forEach(([instructions, name], index) => {
        const li = el('li');
        const id = path.id + '.' + index;
        const label = el('label');
        const control = el('input');
        control.type = 'checkbox';
        control.checked = current.steps.includes(id);
        label.append(control, document.createTextNode(' ' + name));
        li.append(label, el('p', instructions));
        control.onchange = () => {
          if (mark('steps', id, control.checked)) progressText();
          else readout.textContent = t('تعذّر حفظ التقدّم في هذا المتصفح.', 'This browser could not save progress.');
        };
        inputs.push(control);
        checklist.append(li);
      });
      progressText();
      body.replaceChildren(title, el('p', locale(path.why)));
      if (workflow) {
        const meta = t('وقت تدريبي تقديري ', 'Suggested practice time ') + path.minutes + t(' دقيقة. يمكنك إتمام التمرين مجانًا بالورق أو محرر نصوص.', ' minutes. Complete the exercise for free with paper or a text editor.');
        const level = ['developers','researchers','games'].includes(path.id) ? t('متوسط', 'Intermediate') : t('مبتدئ', 'Beginner');
        body.append(el('p', meta), el('small', t('المستوى المقترح · ', 'Suggested level · ') + level), section(t('خطوات المسار', 'Workflow steps'), checklist, readout));
      } else {
        body.append(section(t('ابدأ هنا', 'Start here'), el('p', locale(path.prep))), section(t('افحص النتيجة', 'Check the result'), el('p', locale(path.check))));
      }
      body.append(promptEditor(locale(path.prompt)), section(t('أدوات من الدليل', 'Tools in the directory'), toolLinks(path.aids)));
      if (!workflow) body.append(button(t('تتبّع خطوات هذه المهمة', 'Track this workflow'), () => open('workflows', path.id)));
    };
    picker.select.onchange = draw;
    draw();
    return [picker.label, body];
  }

  function academy() {
    const first = lessons.find(lesson => !progress().lessons.includes(lesson.id)) || lessons[0];
    const picker = namedSelect(t('اختر درسًا', 'Choose a lesson'), lessons.map(lesson => [lesson.id, locale(lesson.level) + ' · ' + locale(lesson.title)]), first.id);
    const body = el('div');
    const total = live();
    const updateTotal = () => {
      const count = progress().lessons.length;
      total.textContent = t('دروس اجتزتها ', 'Lessons passed ') + count + ' / ' + lessons.length;
    };
    const draw = () => {
      const lesson = lessons.find(item => item.id === picker.select.value);
      const choices = el('fieldset');
      choices.append(el('legend', locale(lesson.question)));
      let choice;
      lesson.answers.forEach((answer, index) => {
        const wrapper = el('div');
        const label = el('label');
        const input = el('input');
        input.type = 'radio';
        input.name = 'atlas-academy-answer';
        input.onchange = () => { choice = index; };
        label.append(input, document.createTextNode(' ' + locale(answer)));
        wrapper.append(label);
        choices.append(wrapper);
      });
      const result = live();
      const check = button(t('تحقّق من إجابتي', 'Check my answer'), () => {
        if (choice === undefined) {
          result.textContent = t('اختر إجابة أولًا.', 'Choose an answer first.');
          return;
        }
        if (choice !== lesson.correct) {
          result.textContent = t('راجع الاختيار وجرب مرة أخرى. ', 'Review your choice and try again. ') + locale(lesson.reason);
          return;
        }
        const kept = mark('lessons', lesson.id, true);
        result.textContent = t('إجابة صحيحة. ', 'Correct. ') + locale(lesson.reason);
        if (!kept) result.append(document.createTextNode(t(' تعذّر حفظ التقدّم.', ' Progress could not be saved.')));
        updateTotal();
      });
      body.replaceChildren(section(locale(lesson.title), el('p', locale(lesson.core))), section(t('تطبيق عملي', 'Try it yourself'), el('p', locale(lesson.exercise))), choices, check, result);
      if (lesson.id === 'evidence') body.append(button(t('عرض شروط التعليم', 'View education terms'), () => open('deals')));
    };
    picker.select.onchange = draw;
    draw();
    updateTotal();
    return [picker.label, total, body, external(t('توجيهات اليونسكو للذكاء الاصطناعي في التعليم', 'UNESCO guidance on AI in education'), sources.guidance)];
  }

  function priceConverter() {
    const label = el('label', t('السعر المنشور بالدولار الأمريكي', 'Listed price in US dollars'));
    const usd = el('input');
    usd.type = 'number';
    usd.min = '0';
    usd.step = 'any';
    usd.inputMode = 'decimal';
    usd.placeholder = 'USD';
    label.append(document.createTextNode(' '), usd);
    const result = live();
    usd.oninput = () => {
      const number = usd.valueAsNumber;
      result.textContent = Number.isFinite(number) && number >= 0
        ? t('القيمة التقريبية ', 'Approximate value ') + new Intl.NumberFormat(t('ar-OM','en-OM'), {style:'currency',currency:'OMR'}).format(number / 2.6008)
        : '';
    };
    const source = t('https://cbo.gov.om/ar/Pages/FixedPeg.aspx','https://cbo.gov.om/Pages/FixedPeg.aspx');
    return section(t('كم يعادل السعر بالريال العُماني؟', 'What is the price in Omani rials?'), label, result,
      el('p', t('يعادل الريال 2.6008 دولار وفق سعر الربط الرسمي. التقريب يستثني رسوم البنك والضرائب، ويحتفظ بفترة الفوترة الأصلية.',
                'The official peg is USD 2.6008 per rial. This estimate excludes bank fees and tax and keeps the original billing period.')),
      external(t('سعر الربط لدى البنك المركزي العُماني','Central Bank of Oman exchange-rate peg'), source));
  }
  function article(title, description, ...children) {
    return section(locale(title), el('p', locale(description)), ...children);
  }
  function arabic() {
    return [
      article(['الكتابة وصناعة المحتوى','Writing and content'], ['تدرج Google العربية وسلطنة عُمان ضمن اللغات والبلدان المدعومة في تطبيق Gemini على الويب. اختبر فقرة فصحى ثم اطلب صياغة مناسبة لقارئ عُماني، وراجع المفردات محليًا.','Google lists Arabic and Oman for the Gemini web app. Try one passage in Modern Standard Arabic, then ask for a version for an Omani reader and review its vocabulary.'],
        toolLinks(['gemini']), external(t('لغات Gemini وبلدانه','Gemini languages and regions'), sources.gemini)),
      article(['الترجمة','Translation'], ['تورد Google العربية ضمن لغات ترجمة الكلام المباشرة على Android. جرّب جملة لها معنيان واشرح السياق قبل المقارنة، مثل الفرق بين «عَلَم» و«عِلْم».','Google lists Arabic for live speech translation on Android. Compare a sentence with and without context. For example, vowel marks distinguish عَلَم (flag) from عِلْم (knowledge).'],
        toolLinks(['google-translate']), external(t('لغات الترجمة المباشرة','Live translation languages'), sources.translate)),
      article(['الصوت العربي','Arabic narration'], ['يدعم نموذج Eleven Multilingual v2 العربية. افحص نطق أسماء الأماكن مثل صُحار وأرقام التواريخ قبل تصدير التسجيل. قوائم اللغات توضّح تغطية كل نموذج.','Eleven Multilingual v2 supports Arabic. Check the pronunciation of place names such as Sohar and spoken dates before exporting. Model documentation lists coverage separately.'],
        toolLinks(['elevenlabs']), external(t('لغات نماذج ElevenLabs','ElevenLabs model languages'), sources.voice)),
      article(['التعليم والمذاكرة','Learning and revision'], ['تذكر Google العربية الفصحى والمصرية ضمن لغات المخرجات في دفترها على الويب. اختر العربية واختبر سؤالًا من فقرة تملكها، ثم قارن الإجابة بموضعها في المصدر. يختلف الدعم حسب الميزة.','Google lists Modern Standard and Egyptian Arabic as output languages for its web notebook. Select Arabic, ask one question about a passage you own, and check the answer against the passage. Feature coverage varies.'],
        toolLinks(['notebooklm']), external(t('لغة مخرجات الدفتر','Notebook output languages'), sources.notebook)),
      priceConverter()
    ];
  }
  function deals() {
    return [
      article(['Canva Education للمدارس','Canva Education for schools'],
        ['مجاني للمعلمين والطلاب المؤهلين في المرحلة المدرسية. إذا كنت طالبًا فاطلب دعوة من معلمك أو مدرستك. للكليات والجامعات برنامج مستقل تحدده المؤسسة.','Free for eligible school teachers and students. A school student can request a classroom invitation from their teacher or school. Higher education access is arranged separately by the institution.'],
        el('p', t('يستمر وصول المعلم أو المؤسسة ما دامت الأهلية قائمة. تذكر Canva إعادة التحقق كل ثلاث سنوات.','Teacher or institution access lasts while eligible. Canva specifies re-verification every three years.')),
        linkRow(external(t('شروط الأهلية','Eligibility'), sources.canva),external(t('كيف ينضم الطالب؟','How students join'), sources.classroom))),
      article(['GitHub Student Developer Pack','GitHub Student Developer Pack'],
        ['يضم البرنامج أدوات ومزايا مجانية لطلاب مؤهلين بعد التحقق. يشترط GitHub حسابًا شخصيًا وعمر 13 سنة فأكثر وإثبات الدراسة الحالية في برنامج يمنح شهادة أو دبلومًا، ومنه المدرسة الثانوية.','The program includes free developer benefits for verified eligible students. GitHub requires a personal account, age 13 or above and current enrolment in a degree- or diploma-granting program, which can include high school.'],
        el('p', t('لكل شريك شروطه ومدته. افتح بند العرض لمعرفة ما يشمله وتاريخ انتهائه قبل استخدامه. قدّم إثبات الدراسة مباشرة إلى GitHub.','Each partner sets its own coverage and term. Read the individual offer before using it. Submit enrolment evidence only to GitHub.')),
        linkRow(external(t('التحقق من الأهلية','Eligibility requirements'), sources.education),external(t('المزايا وشروط كل عرض','Offer details'), sources.pack))),
      el('small', t('تاريخ مراجعة المصدرين 29 نوفمبر 2026. تعرض هذه الصفحة برامج أهلية، وقد يتغيّر نطاقها مع تحديث الشروط.','Sources reviewed on 29 November 2026. Eligibility programs may change when providers update their terms.'))
    ];
  }
  function privacy() {
    return [
      article(['ChatGPT للأفراد','Personal ChatGPT accounts'],
        ['يمكن إيقاف استخدام المحادثات الجديدة لتحسين النماذج من إعدادات عناصر التحكم بالبيانات. تذكر OpenAI أن إرسال تقييم اختياري لإجابة قد يتيح استخدام المحادثة المرتبطة به.','Data Controls lets you opt out of using new conversations for model improvement. OpenAI explains that submitting optional feedback can allow use of the linked conversation.'],
        el('p', t('عند حذف محادثة محفوظة، تُزال من حسابك وتُجدول للإزالة خلال 30 يومًا، مع استثناءات للبيانات المفصولة عن الهوية أو الالتزامات الأمنية والقانونية.','Deleting a saved chat removes it from your account and schedules deletion within 30 days, subject to de-identification, security and legal exceptions.')),
        linkRow(external(t('ضوابط التدريب','Training controls'), sources.openai),external(t('الحذف والاحتفاظ','Deletion and retention'), sources.retention))),
      article(['سجل Gemini للحسابات الشخصية','Gemini activity for personal accounts'],
        ['توضح Google أن إيقاف حفظ النشاط يمنع استخدام المحادثات اللاحقة لتحسين نماذجها ما دمت لم ترسل تقييمًا. تُحتفظ بالمحادثات المؤقتة أو التي يكون النشاط فيها متوقفًا لمدة 72 ساعة لتقديم الخدمة وحمايتها.','Google says that with Keep Activity off, future chats are excluded from AI model improvement unless you send feedback. Temporary chats and chats with activity off are retained for 72 hours to provide and protect the service.'],
        external(t('تفاصيل الخصوصية من Google','Google privacy details'), sources.geminiPrivacy)),
      article(['الترجمة على الجهاز','Translation on your device'],
        ['في ترجمة Google على Android افتح قائمة اللغات ونزّل اللغات التي يظهر بجانبها زر التنزيل. جرّب عبارة في وضع الطيران للتأكد أن الحزمة اللازمة موجودة على جهازك.','In Google Translate on Android, open the languages list and download languages showing the download button. Try a phrase in airplane mode to check that your device has the required language pack.'],
        external(t('تنزيل لغات الترجمة','Download languages for offline use'), sources.offline)),
      article(['قبل رفع ملف','Before uploading a file'], ['استخدم عينة قصيرة تملك حق مشاركتها، واحذف أسماء الأشخاص والعناوين وبيانات الحساب. راجع خيارات التدريب والاحتفاظ والحذف لكل خدمة ونوع حساب.','Use a short sample you have permission to share. Remove names, addresses and account information. Check training, retention and deletion controls for the service and account type.']),
      button(t('سياسة خصوصية أطلس','Atlas privacy notice'), () => open('help','privacy'))
    ];
  }

  const helpTopics = [
    ['about',['من نحن','About Atlas'],['دليل مستقل يساعدك على اختيار أداة وفق المهمة والميزانية واللغة. افتح بطاقة الأداة لتجد استخدامها ومصادرها، ثم جرّب تمرينًا مناسبًا قبل اعتمادها.','Atlas is an independent directory for choosing tools by task, budget and language. Open a profile for use cases and sources, then try a relevant exercise before adopting a tool.']],
    ['start',['كيف أبدأ؟','How do I start?'],['اكتب المهمة في البحث أو المستشار، مثل «أريد تلخيص درس بالعربية». افتح التفاصيل، افحص حدود الخطة ثم أضف أداتين إلى المقارنة. يمكنك تصفح الدليل من دون حساب.','Enter a task such as “summarize a lesson in Arabic” in search or the advisor. Open a result, check plan limits and add two tools to Compare. You can browse without an account.']],
    ['account',['الدخول واستعادة كلمة المرور','Sign-in and password recovery'],['افتح «الحساب» واختر استعادة كلمة المرور وأدخل بريد حسابك. افتح أحدث رسالة طلبتها. إذا تعذّر ضغط الرابط، استخدم الرابط النصي الكامل إن ظهر أو رمز التحقق المتاح في شاشة الحساب. لا تشارك رموز الدخول في البلاغات.','Open Account, choose password recovery and enter your account email. Use the newest message you requested. If tapping fails, use the full text link when shown or the verification code offered by the account screen. Keep sign-in codes out of support reports.']],
    ['privacy',['سياسة خصوصية أطلس','Atlas privacy notice'],['يستضيف GitHub Pages ملفات الموقع، ويدير Supabase الحسابات والمساهمات. يحفظ المتصفح التفضيلات والتقدم. عند استخدام مزامنة الحساب، تُنقل البيانات المخصصة للحساب إلى قاعدة البيانات. يصل محتوى المراجعة المعتمدة إلى زوار الصفحة. فتح رابط خارجي يربط جهازك بالمزود وقد يجلب المتصفح موارد من نطاقات أخرى.','GitHub Pages serves site files. Supabase manages accounts and contributions. Your browser stores preferences and progress. Account synchronization transfers account-scoped data to the database. Approved review text becomes visible to readers. Opening a provider link connects your device to that provider and a browser may request assets from other domains.']],
    ['terms',['شروط الاستخدام','Terms of use'],['استخدم فقط محتوى تملك حق مشاركته، وراجع اتفاقية مزود الأداة قبل الاستعمال التجاري. الأسعار والحصص قد تتغير بالبلد والتاريخ. تُعرض هذه السياسات كمسودة تحتاج إلى مراجعة قانونية قبل اعتمادها النهائي.','Share content you have permission to use and review the provider’s licence before commercial use. Prices and quotas can vary by region and date. These policy texts are drafts pending legal review before final adoption.']],
    ['reviews',['سياسة المراجعات','Review policy'],['قيّم تجربة فعلية واذكر المهمة والخطة وتاريخ التجربة. يستطيع الحساب المؤكد تحديث تقييمه للأداة. تُراجع المساهمات قبل عرضها. احذف من نصك بيانات الأشخاص والعبارات المسيئة وأي إعلان غير معلن.','Review something you actually tried. Include the task, plan and approximate date. A verified account can update its own review for a tool. Submissions are moderated before publication. Keep personal details, abuse and undisclosed advertising out of reviews.']],
    ['verification',['كيف نتحقق من المعلومات؟','How are facts checked?'],['نربط المعلومة بمصدر المزود ونذكر تاريخ التحقق عند توثيقها. قد تتصل الخدمة بالرابط آليًا لرصد تغيره. تأكيد السعر يستلزم قراءة الخطة وفترة الفوترة والعملة. أرسل تصحيحًا يتضمن الرابط الرسمي والعبارة المطلوب تعديلها.','Documented facts include a provider source and review date. Automated link checks may flag a change. Validating a price requires reading the plan, billing interval and currency. Send corrections with the official source and the exact field to update.']],
    ['ranking',['كيف تُرتب النتائج؟','How are results evaluated?'],['يربط مستشار أطلس الكلمات والمرادفات والمهام بأدوات الدليل. راجع سبب الترشيح. في الساحة اقرأ المهمة ومعيار القياس والناتج الفعلي. قارن الأداء من جديد على عينة تمثل عملك.','The advisor matches query terms, synonyms and tasks to directory records. Read the reason for a recommendation. In Arena, inspect the input, criterion and actual output, then test a sample from your own work.']],
    ['funding',['الإعلانات والتمويل','Advertising and funding'],['استخدام دليل أطلس مجاني. تُفصح المنصة عن أي رابط عمولة أو موضع رعاية عند عرضه. يبقى ترتيب التوصيات والتقييمات مستقلًا عن المعلنين. تعرض خدمات الأطراف الأخرى أسعارها على مواقعها.','Atlas is free to browse. Any future affiliate links or sponsored placements must be disclosed where they appear. Editorial recommendations and reviews remain independent of advertisers. Other providers set their own prices.']],
    ['support',['اتصل بنا أو اقترح ميزة','Contact and feedback'],['لإرسال بلاغ، حدّد الصفحة والخطوات التي اتبعتها والنتيجة. لاقتراح أداة، أرفق رابطًا رسميًا ووصفًا مختصرًا. يستقبل فريق أطلس البلاغات والاقتراحات في قائمة المراجعة.','For a report, include the page, steps taken and observed result. Tool suggestions should include an official link and short description. Reports and suggestions go to the Atlas moderation queue.']],
    ['changes',['سجل تحديثات أطلس','Atlas changelog'],['أضيفت مسارات تدريبية لاثنتي عشرة فئة، واختبارات قصيرة للأكاديمية، ودليل للعربية في عُمان، ومصادر للعروض التعليمية والخصوصية.','This edition adds practice paths for twelve audiences, short Academy quizzes, an Arabic-language guide for Oman, and sources for education offers and privacy controls.']]
  ];
  function help(selected) {
    const sections = helpTopics.map(([id, heading, body]) => {
      const accordion = el('details');
      const summary = el('summary', locale(heading));
      accordion.open = id === selected;
      accordion.append(summary, el('p', locale(body)));
      if (id === 'privacy') accordion.append(button(t('خصوصية أدوات خارجية','External tool privacy'), () => open('privacy')));
      if (id === 'account' && document.getElementById('account')) accordion.append(button(t('فتح الحساب','Open Account'), () => document.getElementById('account').click()));
      if (id === 'support' && typeof window.AtlasCommunity?.request === 'function') {
        accordion.append(linkRow(
          button(t('الإبلاغ عن مشكلة','Report a problem'), () => window.AtlasCommunity.request('report')),
          button(t('اقتراح أداة','Suggest a tool'), () => window.AtlasCommunity.request('tool')),
          button(t('اقتراح ميزة','Suggest a feature'), () => window.AtlasCommunity.request('feature'))
        ));
      }
      return accordion;
    });
    return sections;
  }
  function open(view, selected) {
    if (!Object.hasOwn(pages, view)) return;
    const body = {
      audiences: () => pathBody(false, selected), workflows: () => pathBody(true, selected),
      academy, arabic, privacy, deals, help: () => help(selected || 'start')
    }[view]();
    const title = el('h2', locale(pages[view]));
    title.id = 'atlas-guide-title';
    show(title, ...body);
    document.getElementById('modal')?.setAttribute('aria-labelledby', title.id);
  }
  return Object.freeze({open});
})();
