'use strict';

const sources = {
  perplexity: 'https://www.perplexity.ai/help-center/en/articles/11187416-which-perplexity-subscription-plan-is-right-for-you',
  notebooklm: 'https://services.google.com/fh/files/misc/quick_start_guide_to_google_ai.pdf',
  canva: 'https://www.canva.com/pricing/',
  continue: 'https://docs.continue.dev/guides/ollama-guide'
};

const guides = {
  free: {
    title: ['أفضل أدوات الذكاء الاصطناعي المجانية حسب المهمة', 'Best free AI tools by task'],
    intro: ['اختر خطة مجانية تبدأ بها للكتابة أو البحث أو التصميم. جرّب نفس المهمة قبل الالتزام بأداة، وراجع حدود الاستخدام في موقع الناشر.', 'Find a free starting plan for writing, research, or design. Run a small trial before committing and check the provider’s usage limits.'],
    trial: ['اكتب فقرة تعريفية في ChatGPT، وتحقق من ادعاء واحد بمصدر أصلي عبر Perplexity، ثم حوّل الفقرة إلى شريحة في Canva. راجع أن الأصول المطلوبة ضمن الخطة المجانية قبل التصدير.', 'Draft an introduction in ChatGPT, verify one claim against an original source via Perplexity, and turn the text into a Canva slide. Check that the assets you need are included before exporting.'],
    picks: [
      ['chatgpt', 'لمسودة أولى أو عصف ذهني. جرّب إعادة كتابة فقرة لجمهور محدد وراجع أي حقائق جديدة.', 'For a first draft or brainstorming. Rewrite a paragraph for a specific audience and check any added facts.'],
      ['perplexity', 'للبحث الأولي مع روابط مصادر. الخطة Standard مجانية، والبحث المتقدم ورفع الملفات لهما حدود.', 'For initial research with source links. Standard is free, with limits on advanced searches and file uploads.'],
      ['canva', 'لتنسيق عرض أو منشور. خطة Free تتيح محرر التصميم، واستخدام الذكاء الاصطناعي فيها محدود.', 'For laying out slides or a post. Canva Free includes the editor, with a limited AI allowance.']
    ]
  },
  students: {
    title: ['أفضل أدوات الذكاء الاصطناعي للطلاب', 'Best AI tools for students'],
    intro: ['راجع من مصادرك، وتدرّب بأسئلة قصيرة، وتأكد من الاستشهادات قبل إدراجها في واجب أو بحث.', 'Review from your own sources, practice with short questions, and verify citations before submitting an assignment or research project.'],
    trial: ['اختر صفحة من درس مسموح برفعه. لخّصها في ثلاث نقاط بنفسك، ثم اطلب سؤالًا لكل نقطة. أجب قبل عرض الحل، وصحّح إجاباتك بالرجوع للدرس.', 'Pick one page you are allowed to upload. Summarize three points yourself, then request one question per point. Answer before revealing the solution and grade yourself against the lesson.'],
    picks: [
      ['notebooklm', 'لمراجعة مصادر الدرس في مكان واحد. ارفع فقط الملفات المسموح بمشاركتها، وافتح موضع الاقتباس للتحقق.', 'For reviewing class sources together. Upload only files you may share and open citations to verify the original passage.'],
      ['chatgpt', 'للتدريب على مفهوم. اطلب سؤالًا واحدًا وتلميحًا عند الحاجة، ثم قارن الشرح بالمنهج.', 'For practicing a concept. Ask for one question and an optional hint, then check the explanation against the course material.'],
      ['perplexity', 'للبحث عن مصادر لمشروع. اقرأ البحث الأصلي وتحقق من تاريخه ومؤلفه بدل الاكتفاء بالملخص.', 'For finding sources for a project. Read the original paper and verify its date and authors rather than relying on a summary.']
    ]
  },
  coding: {
    title: ['أفضل أدوات الذكاء الاصطناعي للبرمجة', 'Best AI tools for coding'],
    intro: ['قارن بين الإكمال داخل المحرر، وتشغيل نموذج محلي، وشرح الكود في المحادثة. ابدأ بمشروع تجريبي صغير بلا بيانات حساسة.', 'Compare editor completions, a local model setup, and conversational code explanations. Start with a small demo project that contains no sensitive data.'],
    trial: ['اكتب دالة لتحويل تاريخ وحدد ثلاث حالات اختبار منها إدخال فارغ. جرّبها في أداتين وقارن نجاح الاختبارات ووضوح شرح التعديلات.', 'Write a date conversion function and specify three tests, including empty input. Try two tools and compare the passing tests and clarity of the explanation.'],
    picks: [
      ['github-copilot', 'للإكمال والمحادثة داخل المحررات المدعومة. تتضمن الخطة المجانية حصصًا للاستخدام، راجع تفاصيلها الرسمية.', 'For completions and chat in supported editors. The free plan has usage limits listed in the plan details.'],
      ['continue', 'لتجربة نموذج محلي عبر Ollama. يحتاج إعدادًا وموارد على جهازك، وتعتمد الجودة على النموذج المختار.', 'For trying a local model with Ollama. It takes setup and machine resources, and quality depends on your model.'],
      ['claude', 'لشرح دالة أو مراجعة قرار تقني. شارك مثالًا صغيرًا بعد إزالة الأسرار، واختبر أي تعديل يقترحه.', 'For explaining a function or reviewing a design decision. Share a small example without secrets and test suggested changes.']
    ]
  },
  design: {
    title: ['أفضل أدوات الذكاء الاصطناعي للتصميم', 'Best AI tools for design'],
    intro: ['اختر بين محرر للتنسيق وأداة لتوليد فكرة بصرية. افحص وضوح النص وحقوق الأصول وإمكانية التصدير قبل اعتماد التصميم.', 'Choose between a layout editor and a tool for generating visual concepts. Check text legibility, asset rights, and export options before finalizing.'],
    trial: ['صمّم منشورًا لفعالية تعليمية باستخدام مقاس واحد. ولّد فكرة بصرية في Firefly، ثم ضع العنوان يدويًا في Canva وافحص التصميم على شاشة هاتف.', 'Design one post for an educational event at a fixed size. Generate a visual concept in Firefly, then set the title manually in Canva and inspect it on a phone.'],
    picks: [
      ['canva', 'لتجميع عرض أو منشور من قوالب. تحقّق من العناصر الموسومة بأنها مدفوعة ومن حدود مزايا الذكاء الاصطناعي.', 'For putting together a slide deck or post from templates. Check paid asset markers and AI feature limits.'],
      ['adobe-firefly', 'لتوليد أفكار وصور من وصف. راجع الرصيد المتاح في الخطة المجانية وشروط استخدام الناتج قبل النشر.', 'For turning a description into visual concepts. Check the free credit allowance and output terms before publishing.']
    ]
  },
  'chatgpt-alternatives': {
    title: ['أفضل بدائل ChatGPT المجانية', 'Best free ChatGPT alternatives'],
    intro: ['قارن بديلًا للمحادثة والكتابة وآخر للبحث بالمصادر. لكل منهما خطة مجانية بحدود مختلفة حسب الخدمة.', 'Compare a conversational writing assistant with a source-led search tool. Both have free tiers with different service limits.'],
    trial: ['اطلب صياغة بريد قصير في Claude ثم تحقق من معلومة في Perplexity. قيّم وضوح النتيجة وقدرتك على التحقق منها قبل اختيار الأداة التي ستستخدمها بانتظام.', 'Draft a short email with Claude, then check a claim in Perplexity. Judge clarity and verifiability before deciding which tool to use regularly.'],
    picks: [
      ['claude', 'اختره للمحادثة أو مراجعة مسودة. راجع حدود الاستخدام في صفحة الخطط الرسمية قبل العمل على نص طويل.', 'Choose it for conversation or draft revision. Check the official usage limits before starting a long document.'],
      ['perplexity', 'اختره لاكتشاف المصادر على الويب. افتح المصدر الأصلي للتحقق، وراجع حدود البحث المتقدم في خطة Standard.', 'Choose it for finding web sources. Open the original source to check a claim and review Standard’s advanced-search limits.']
    ]
  }
};

module.exports = { guides, sources };
