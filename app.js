'use strict';
const $=id=>document.getElementById(id), el=(tag,txt)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x};
let ar=localStorage.lang!=='en', tools=[], chosen=new Set(), favorites=new Set(JSON.parse(localStorage.atlasFavorites||'[]')), onlyFav=false, db=null,user=null,isAdmin=false;
const t=(a,b)=>ar?a:b, cat=x=>ar?x.category_ar:x.category;
const workflows={Chat:['حدد السؤال والسياق','اطلب إجابة أو مثالاً','راجع الحقائق والمصادر'],Research:['حدد سؤال البحث','ابحث عن الدراسات والكلمات المفتاحية','راجع المصادر الأصلية'],Images:['صف الصورة المطلوبة','اختر الإعدادات المتاحة وجرب','راجع النتيجة وحقوق الاستخدام'],Video:['جهز وصف المشهد أو ملفاً تملك حقوقه','جرب إعدادات الفيديو المتاحة','راجع المقطع قبل التصدير'],Code:['حدد المشكلة وبيئة العمل','اطلب اقتراحاً للكود','اختبر الكود وراجع الأمان'],Writing:['أدخل مسودة غير حساسة','حدد الجمهور والنبرة','راجع الصياغة بنفسك'],Audio:['جهز نصاً أو تسجيلاً مصرحاً به','اختر ميزة الصوت المناسبة','راجع الجودة والحقوق'],Design:['حدد الهدف والمقاس','أنشئ مسودة تصميم','راجع النصوص والتنسيق'],Productivity:['حدد المهمة','جرب الميزة على بيانات غير حساسة','راجع النتائج قبل اعتمادها'],Learning:['حدد المفهوم الذي تريد تعلمه','اطلب شرحاً وتمريناً','تحقق من فهمك بحل مستقل'],Data:['جهز بيانات غير حساسة','حدد سؤال التحليل','تحقق من الحسابات والنتائج']};
const enSteps={Chat:['Define your question and context','Request an answer or example','Verify facts and sources'],Research:['Define a research question','Search for papers and keywords','Check original sources'],Images:['Describe the desired image','Try available settings','Review output and usage rights'],Video:['Prepare a scene description or authorized asset','Try available video settings','Review before exporting'],Code:['Define the problem and environment','Request a code suggestion','Test and review security'],Writing:['Enter a non-sensitive draft','Specify audience and tone','Review the wording'],Audio:['Prepare authorized text or audio','Choose the relevant audio feature','Check quality and rights'],Design:['Define goal and dimensions','Create a design draft','Review layout and text'],Productivity:['Define the task','Try with non-sensitive data','Review before adopting'],Learning:['Choose a concept','Request an explanation and practice','Solve independently to check understanding'],Data:['Prepare non-sensitive data','Define an analysis question','Verify calculations and results']};
function button(label,fn){let b=el('button',label);b.onclick=fn;return b}function show(...nodes){$('modal').removeAttribute('aria-labelledby');$('content').replaceChildren(...nodes);if(!$('modal').open)$('modal').showModal()}$('close').onclick=()=>$('modal').close();
function link(x){let a=el('a',t('الموقع الرسمي ↗','Official website ↗'));try{let u=new URL(x.url);if(u.protocol==='https:')a.href=u.href}catch{}a.target='_blank';a.rel='noopener noreferrer';return a}
const toolFocus = new Map([["General assistance","المساعدة العامة"],["Long documents","قراءة المستندات الطويلة"],["Multimodal assistance","المساعدة بالنص والصور"],["Everyday assistance","المهام اليومية"],["Multiple models","تجربة نماذج متعددة"],["Reasoning","الاستدلال وحل المسائل"],["Multilingual assistance","المساعدة بلغات متعددة"],["Open models","تجربة نماذج مفتوحة"],["Research assistance","المساعدة في البحث"],["Source discovery","العثور على المصادر"],["Literature review","مراجعة الأدبيات"],["Scientific questions","الأسئلة العلمية"],["Citation context","فهم سياق الاستشهادات"],["Paper discovery","اكتشاف الدراسات"],["Paper relationships","تتبّع العلاقات بين الأبحاث"],["Academic search","البحث الأكاديمي"],["Paper explanation","شرح الأوراق البحثية"],["Source-based notes","إعداد ملاحظات من المصادر"],["Computational answers","حل المسائل بالحوسبة"],["Artistic imagery","إنشاء صور فنية"],["Creative imagery","إنشاء صور إبداعية"],["Text in images","كتابة نص داخل الصور"],["Visual assets","إنشاء عناصر بصرية"],["Vector design","تصميم رسوم متجهة"],["Visual exploration","استكشاف أفكار بصرية"],["Design assets","إعداد مواد للتصميم"],["Creative assets","مواد بصرية إبداعية"],["Digital art","إنشاء فن رقمي"],["Image generation","توليد الصور"],["Image editing","تحرير الصور"],["Product photos","إعداد صور المنتجات"],["Video generation","توليد الفيديو"],["Short clips","إنشاء مقاطع قصيرة"],["Motion generation","إنشاء مشاهد متحركة"],["Presenter videos","إنشاء فيديو بمقدّم"],["Avatar videos","إنشاء فيديو بأفاتار"],["Video editing","تحرير الفيديو"],["Social videos","إعداد مقاطع للتواصل الاجتماعي"],["Transcript editing","تحرير الفيديو من النص المفرّغ"],["Script to video","تحويل النص إلى فيديو"],["Narrated videos","إنتاج فيديو بسرد صوتي"],["Code editing","تحرير الأكواد"],["Code suggestions","اقتراح الأكواد"],["IDE assistance","المساعدة داخل محرر البرمجة"],["Browser development","التطوير من المتصفح"],["Code completion","إكمال الأكواد"],["IDE integration","الدمج مع محرر البرمجة"],["Terminal coding","البرمجة من سطر الأوامر"],["Code search","البحث في الأكواد"],["UI prototypes","إنشاء نماذج للواجهات"],["Web prototypes","إنشاء نماذج لمواقع الويب"],["App prototypes","إنشاء نماذج للتطبيقات"],["Code review","مراجعة الأكواد"],["Grammar","تصحيح القواعد"],["Paraphrasing","إعادة الصياغة"],["Rewriting","تحسين الصياغة"],["Marketing copy","كتابة المحتوى التسويقي"],["Business copy","كتابة المحتوى التجاري"],["Content drafts","إعداد مسودات المحتوى"],["Creative writing","الكتابة الإبداعية"],["Proofreading","التدقيق اللغوي"],["Editing","تحرير النصوص"],["Short drafts","كتابة مسودات قصيرة"],["Voice synthesis","توليد الصوت"],["Narration","التعليق الصوتي"],["Reading aloud","قراءة النص بصوت مسموع"],["Audio cleanup","تنظيف التسجيلات الصوتية"],["Noise reduction","تقليل ضوضاء الخلفية"],["Speech enhancement","تحسين وضوح الكلام"],["Music generation","توليد الموسيقى"],["Background music","إنتاج موسيقى خلفية"],["Graphic design","التصميم الجرافيكي"],["Presentations","إنشاء العروض التقديمية"],["Slide layouts","تنسيق الشرائح"],["Slide drafts","إعداد مسودات الشرائح"],["Interface design","تصميم الواجهات"],["UI mockups","تخطيط نماذج الواجهات"],["Web design","تصميم صفحات الويب"],["Site planning","تخطيط هيكل المواقع"],["Logo concepts","ابتكار أفكار للشعارات"],["Workspace writing","الكتابة داخل مساحة العمل"],["Task management","إدارة المهام"],["Project workflows","تنظيم سير المشاريع"],["Work management","تنظيم العمل"],["Automation","أتمتة المهام"],["Workflow automation","أتمتة سير العمل"],["Meeting notes","إعداد ملاحظات للاجتماعات"],["Meeting summaries","تلخيص الاجتماعات"],["Transcripts","تفريغ المحادثات"],["Knowledge notes","تنظيم ملاحظات المعرفة"],["Task planning","تخطيط المهام"],["Guided learning","التعلّم الموجّه"],["Flashcards","المراجعة ببطاقات التعلّم"],["Math explanations","شرح مسائل الرياضيات"],["Study support","المساعدة في الدراسة"],["Language practice","ممارسة اللغات"],["Translation","ترجمة النصوص"],["Math practice","التدرّب على الرياضيات"],["Teaching support","مساعدة المعلمين"],["Lesson planning","تخطيط الدروس"],["Learning materials","إعداد مواد تعليمية"],["Paper explanations","شرح الأوراق البحثية"],["Data exploration","استكشاف البيانات"],["Spreadsheets","العمل على جداول البيانات"],["Analytics","تحليل البيانات"],["Predictive analytics","التحليل التنبؤي"],["Predictive modeling","بناء نماذج تنبؤية"],["Visual analytics","تحليل البيانات بصريًا"],["Business analytics","تحليل بيانات الأعمال"],["Data notebooks","تحليل البيانات في دفاتر تفاعلية"],["Data workflows","تنظيم سير معالجة البيانات"],["Machine learning","تعلّم الآلة"]]);
const examples = {
  Chat: ['اطلب شرح فكرة أو مسودة، ثم راجع الإجابة.', 'Ask for an explanation or draft, then check the response.'],
  Research: ['ابدأ بسؤال بحثي، ثم راجع الدراسات والمصادر الأصلية.', 'Start with a research question and review the original sources.'],
  Images: ['جرّب وصفًا يحدد الموضوع والأسلوب والألوان.', 'Try a brief that specifies the subject, style, and colors.'],
  Video: ['صف مشهدًا قصيرًا وحدد الحركة والمدة التقريبية.', 'Describe a short scene, its movement, and approximate duration.'],
  Code: ['جرّب على مشروع صغير واختبر النتائج قبل اعتمادها.', 'Try it on a small project and test the results before adopting them.'],
  Writing: ['اكتب فكرة أولية وحدد الجمهور والنبرة المطلوبة.', 'Start with an idea and specify your audience and tone.'],
  Audio: ['جرّب عينة قصيرة تملك حق استخدامها وراجع جودة النتيجة.', 'Try a short sample you have permission to use and check the output quality.'],
  Design: ['حدد نوع التصميم ومقاسه وابدأ بمسودة بسيطة.', 'Choose the format and dimensions before starting a draft.'],
  Productivity: ['اختر مهمة متكررة وجرب تنظيمها أو أتمتة خطوة منها.', 'Pick a repeatable task and organize it or automate one step.'],
  Learning: ['اختر مفهومًا للمراجعة ثم اختبر فهمك بتمرين.', 'Choose a concept to review and test your understanding with an exercise.'],
  Data: ['ابدأ بجدول تجريبي وحدد السؤال الذي تريد الإجابة عنه.', 'Use a sample table and define the question you want to answer.']
};
const focus = tool => ar ? toolFocus.get(tool.focus) || tool.focus : tool.focus;

function brandImage(tool) {
  const badge = el('span', tool.name.slice(0, 2).toUpperCase());
  badge.className = 'logo';
  badge.translate = false;
  badge.setAttribute('aria-hidden', 'true');
  try {
    const url = new URL(tool.url);
    if (url.protocol !== 'https:') return badge;
    const image = el('img');
    image.alt = '';
    image.width = 48;
    image.height = 48;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    badge.append(image);
    image.onload = () => badge.classList.add('has-image');
    image.onerror = () => {
      if (image.dataset.fallback) {
        image.remove();
        return;
      }
      image.dataset.fallback = 'true';
      image.src = url.origin + '/favicon.ico';
    };
    image.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(url.hostname) + '&sz=128';
  } catch {
    // Keep the initials when the official website is missing or invalid.
  }
  return badge;
}

function toolTitle(tag, tool) {
  const heading = el(tag, tool.name);
  heading.translate = false;
  heading.dir = 'auto';
  return heading;
}

function toolHeader(tag, tool) {
  const header = el('div');
  header.className = 'tool-header';
  const title = el('div');
  const category = el('span', cat(tool));
  category.className = 'category-tag';
  title.append(category, toolTitle(tag, tool));
  header.append(brandImage(tool), title);
  return header;
}

const featuredTools = {
  chatgpt: ['شرح المفاهيم، تلخيص المستندات، وتوليد المسودات والأفكار.', 'المحادثة وتحليل الملفات والصور حسب الخطة.', 'https://help.openai.com/', 'Explain concepts, summarize documents and draft ideas.', 'Chat, file and image analysis depending on plan.'],
  claude: ['تلخيص تقارير طويلة، مراجعة النصوص ومناقشة الأكواد.', 'التعامل مع المستندات الطويلة وإنشاء مخرجات قابلة للمراجعة.', 'https://support.claude.com/', 'Summarize long reports, review writing and discuss code.', 'Long-document workflows and reviewable outputs.'],
  gemini: ['شرح الصور والإجابة عن الأسئلة وصياغة المسودات.', 'مدخلات نصية وبصرية وتكاملات تختلف حسب الحساب.', 'https://support.google.com/gemini/', 'Explain images, answer questions and draft content.', 'Text and visual inputs, with account-dependent integrations.'],
  perplexity: ['استكشاف موضوع والعثور على مصادر للمراجعة.', 'إجابات تتضمن روابط للمصادر كي ترجع إليها.', 'https://www.perplexity.ai/help-center', 'Explore a topic and find sources for review.', 'Answers include links to sources you can inspect.'],
  notebooklm: ['مذاكرة ملفاتك وتجميع ملاحظات من المصادر المضافة.', 'تلخيص المصادر وطرح أسئلة مرتبطة بمحتواها.', 'https://support.google.com/notebooklm/', 'Study your files and synthesize notes from your sources.', 'Source summaries and questions grounded in uploaded material.'],
  midjourney: ['عمل تصورات فنية ولوحات مرجعية وأفكار بصرية.', 'توليد صور من أوصاف وإعادة تجربة التكوين والأسلوب.', 'https://docs.midjourney.com/', 'Create artistic concepts, reference boards and visual ideas.', 'Prompt-based image generation and style exploration.'],
  canva: ['تصميم منشورات وعروض وملصقات.', 'قوالب قابلة للتحرير وتعاون وأدوات تصميم مدعومة بالذكاء الاصطناعي.', 'https://www.canva.com/help/', 'Design posts, presentations and posters.', 'Editable templates, collaboration and AI-assisted design tools.'],
  cursor: ['فهم مشروع برمجي، تعديل ملفات واقتراح أكواد.', 'محرر برمجي يدمج المساعدة مع سياق المشروع.', 'https://cursor.com/docs', 'Understand a project, edit files and draft code.', 'Coding assistance integrated into an editor with project context.'],
  elevenlabs: ['إعداد تعليق صوتي وقراءة النصوص بأصوات مولّدة.', 'تحويل النص إلى كلام وخيارات تخصيص تختلف حسب الخدمة.', 'https://elevenlabs.io/docs', 'Produce narration and read text in generated voices.', 'Text-to-speech with service-dependent customization.'],
  runway: ['عمل لقطات قصيرة وتجربة أفكار لمشاهد مرئية.', 'أدوات لتوليد الفيديو والعمل على الأصول البصرية.', 'https://help.runwayml.com/', 'Make short clips and explore scene ideas.', 'Tools for video generation and working with visual assets.']
};

const toolInputs = {
  Chat: ['سؤال أو نص أو ملف إذا كانت الأداة تدعمه.', 'A question, text or supported file.'],
  Research: ['سؤال بحثي أو عنوان دراسة أو كلمات مفتاحية.', 'A research question, paper title or keywords.'],
  Images: ['وصف بصري أو صورة مرجعية تملك حق استخدامها.', 'A visual brief or a reference image you can use.'],
  Video: ['سيناريو قصير أو وصف مشهد أو مادة مرئية.', 'A short script, scene brief or visual material.'],
  Code: ['مهمة برمجية أو مقتطف كود أو مشروع تجريبي.', 'A coding task, snippet or sample project.'],
  Writing: ['مسودة أو فكرة، مع تحديد الجمهور والنبرة.', 'A draft or idea, with an audience and tone.'],
  Audio: ['نص أو تسجيل تملك حق استخدامه.', 'Text or a recording you have permission to use.'],
  Design: ['فكرة ومقاس ومحتوى مرئي أو نصي.', 'A brief, dimensions and visual or written content.'],
  Productivity: ['مهمة أو عملية عمل أو ملاحظات اجتماع.', 'A task, workflow or meeting notes.'],
  Learning: ['موضوع أو نص أو سؤال للمراجعة.', 'A topic, text or question to review.'],
  Data: ['بيانات تجريبية وسؤال واضح للتحليل.', 'Sample data and a specific analysis question.']
};

const atlasTasks = [["تلخيص مستند","Summarize a document","chatgpt claude gemini notebooklm"],["البحث عن مصادر","Find sources","perplexity elicit consensus semantic-scholar scite"],["تصميم عرض","Design a presentation","canva gamma beautiful-ai pitch slidesai"],["إنشاء صور","Generate images","midjourney adobe-firefly ideogram leonardo-ai recraft"],["صناعة فيديو","Create video","runway pika luma kling synthesia heygen"],["تعليق صوتي","Create narration","elevenlabs murf playht fliki"],["مساعدة برمجية","Get coding help","cursor github-copilot windsurf replit continue"],["تحليل جدول","Analyze a spreadsheet","julius-ai rows tableau power-bi hex"],["تصحيح الكتابة","Proofread writing","grammarly languagetool prowritingaid quillbot"],["تعلّم ومراجعة","Study and review","notebooklm quizlet khan-academy photomath duolingo"],["تنظيم العمل","Organize work","notion-ai clickup asana taskade monday"],["إزالة ضوضاء الصوت","Clean audio","auphonic krisp adobe-podcast"]];
const atlasPricing = {"chatgpt":["20","https://chatgpt.com/pricing/","Plus"],"claude":["20","https://claude.com/pricing","Pro"]}; 
const taskTags = tool => atlasTasks.filter(row => row[2].split(' ').includes(tool.id));
const verifiedPrice = tool => atlasPricing[tool.id];
const priceSummary = tool => {
  const price = verifiedPrice(tool);
  return price ? t('مجاني · '+price[2]+' بـ '+price[0]+' دولار/شهر','Free · '+price[2]+' at 
  const detail = el('div');
  detail.className = 'tool-detail';
  detail.append(toolHeader('h2', tool));
  const profile = featuredTools[tool.id];
  const price = verifiedPrice(tool);
  const tags = taskTags(tool);
  const grid = el('div');
  grid.className = 'profile-grid';

  function section(title, ...nodes) {
    const group = el('section');
    group.className = 'profile-section';
    group.append(el('h3', title), ...nodes);
    grid.append(group);
  }

  const description = ar && tool.description_ar && !tool.description_ar.startsWith('أداة ضمن مجال') ? tool.description_ar : '';
  const primary = el('p', focus(tool));
  section(t('الاستخدامات الأساسية', 'Main uses'), primary, ...(profile ? [el('p', ar ? profile[0] : profile[3])] : description ? [el('p', description)] : []));

  if(tags.length) section(t('مهام مناسبة','Suitable tasks'),el('p',tags.map(row=>t(row[0],row[1])).join(' · ')));
  if (profile) section(t('أهم الميزات', 'Key features'), el('p', ar ? profile[1] : profile[4]));
  const inputs = toolInputs[tool.category];
  if (inputs) section(t('ماذا تجهّز قبل البدء؟', 'What to prepare'), el('p', t(...inputs)));

  const steps = el('ol');
  for (const step of (ar ? workflows : enSteps)[tool.category] || []) steps.append(el('li', step));
  if (steps.children.length) section(t('خطوات مقترحة حسب المجال', 'Suggested category workflow'), steps);

  const links = el('div');
  links.className = 'profile-links';
  links.append(link(tool));
  if(price){const official=el('a',t('الأسعار الرسمية ↗','Official pricing ↗')); official.href=price[1]; official.target='_blank';official.rel='noopener noreferrer'; links.append(official); section(t('السعر المعلن','Published pricing'),el('p',priceSummary(tool)),el('small',t('تحققنا في 28 نوفمبر 2026. قد يختلف المبلغ حسب البلد والضرائب.','Checked November 28, 2026. Amount may vary by country and taxes.'))); }
  if (profile) {
    const help = el('a', t('الدعم والتوثيق ↗', 'Help and documentation ↗'));
    help.href = profile[2];
    help.target = '_blank';
    help.rel = 'noopener noreferrer';
    links.append(help);
  }
  section(t('الروابط والخطط', 'Links and plans'), links, el('p', t('تحقق من الخطط والأسعار والميزات المتاحة في الموقع الرسمي.', 'Check the official site for plans, pricing and available features.')));
  detail.append(grid);
  show(detail);
}

const normalizeSearch = value => value.normalize('NFKC').toLowerCase()
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').trim();

function render() {
  const words = normalizeSearch($('search').value).split(/\s+/);
  const category = $('category').value;
  const task = $('atlas-task')?.value;
  const taskRow = task ? atlasTasks[Number(task)] : null;
  const list = tools.filter(tool => {
    if(taskRow && !taskTags(tool).includes(taskRow))return false;
    if (category && tool.category !== category || onlyFav && !favorites.has(tool.id)) return false;
    const text = normalizeSearch([tool.name, tool.focus, focus(tool), tool.category, tool.category_ar, tool.description_ar, ...taskTags(tool).flatMap(row=>row.slice(0,2))].join(' '));
    return words.every(word => text.includes(word));
  });
  $('count').textContent = list.length + t(' أداة', ' tools');
  $('compare').textContent = t('مقارنة', 'Compare') + ' (' + chosen.size + ')';
  const grid = $('grid');
  grid.replaceChildren();
  if (!list.length) {
    grid.append(el('p', onlyFav
      ? t('لا توجد أدوات مفضلة تطابق البحث.', 'No favorites match your search.')
      : t('لم نجد أدوات مطابقة. جرّب كلمات أخرى أو غيّر المجال.', 'No matching tools. Try different words or change the category.')));
    return;
  }
  for (const tool of list) {
    const card = el('article');
    card.className = 'card';
    const actions = el('div');
    actions.className = 'tool-actions';
    const open = button(t('التفاصيل', 'Details'), () => details(tool));
    open.className = 'tool-open';
    const favorite = favorites.has(tool.id);
    const favoriteButton = button(favorite ? '★' : '☆', () => {
      if (favorites.has(tool.id)) favorites.delete(tool.id);
      else favorites.add(tool.id);
      localStorage.atlasFavorites = JSON.stringify([...favorites]);
      render();
    });
    favoriteButton.setAttribute('aria-label', t('المفضلة', 'Favorite') + ' · ' + tool.name);
    favoriteButton.setAttribute('aria-pressed', favorite);
    const compared = chosen.has(tool.id);
    const compareButton = button(compared ? '✓' : '+', () => {
      if (chosen.has(tool.id)) chosen.delete(tool.id);
      else if (chosen.size < 4) chosen.add(tool.id);
      render();
    });
    compareButton.setAttribute('aria-label', t('المقارنة', 'Compare') + ' · ' + tool.name);
    compareButton.setAttribute('aria-pressed', compared);
    compareButton.disabled = !compared && chosen.size >= 4;
    actions.append(open, favoriteButton, compareButton);
    const specialty = el('p', focus(tool));
    specialty.className = 'tool-focus';
    card.append(toolHeader('h3', tool), specialty, actions, link(tool));
    grid.append(card);
  }
}
function labels(){renderTaskPicker();document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';$('lang').textContent=ar?'EN':'عربي';$('headline').textContent=t('اكتشف عالم الذكاء الاصطناعي','Explore the world of AI');$('intro').textContent=t('ابحث وقارن واختر الأداة المناسبة لمهمتك','Discover, compare and choose tools for your task');$('search').placeholder=t('ابحث عن أداة أو مجال','Search tools or categories');$('fav').textContent=t('المفضلة','Favorites')+(onlyFav?' ✓':'');$('account').textContent=user?t('الحساب','Account'):t('تسجيل الدخول','Sign in');$('recommend').textContent=t('رشح لي أداة','Find a tool');$('disclaimer').textContent=t('دليل مستقل. المعلومات والأسعار تحتاج مراجعة دورية.','Independent directory. Features and pricing require periodic verification.');let old=$('category').value;$('category').replaceChildren(new Option(t('جميع المجالات','All categories'),''));for(let x of new Map(tools.map(x=>[x.category,x])).values())$('category').add(new Option(cat(x),x.category));$('category').value=old;render()}
$('search').oninput=render;$('category').onchange=render;$('lang').onclick=()=>{ar=!ar;localStorage.lang=ar?'ar':'en';labels()};$('theme').onclick=()=>{document.body.classList.toggle('light');localStorage.atlasTheme=document.body.classList.contains('light')?'light':'dark'};if(localStorage.atlasTheme==='light')document.body.classList.add('light');$('fav').onclick=()=>{onlyFav=!onlyFav;labels()};
$('compare').onclick=()=>{let xs=tools.filter(x=>chosen.has(x.id));if(xs.length<2)return show(el('p',t('اختر أداتين على الأقل باستخدام +','Select at least two tools using +')));let table=el('table');for(let row of [[t('الأداة','Tool'),...xs.map(x=>x.name)],[t('المجال','Category'),...xs.map(cat)],[t('التخصص','Focus'),...xs.map(focus)],[t('السعر','Pricing'),...xs.map(priceSummary)]]){let tr=el('tr');row.forEach(v=>tr.append(el('td',v)));table.append(tr)}show(el('h2',t('المقارنة','Comparison')),table)};
$('recommend').onclick=()=>{let s=$('category').cloneNode(true),q=el('input');q.placeholder=t('كلمة مفتاحية بالإنجليزية','Optional keyword');let result=el('div');show(el('h2',t('حدد مجال احتياجك','Choose your task category')),s,q,button(t('عرض المرشحات','Find matches'),()=>{let a=tools.filter(x=>!s.value||x.category===s.value).map(x=>({x,score:q.value.trim()&&x.focus.toLowerCase().includes(q.value.toLowerCase().trim())?1:0})).sort((a,b)=>b.score-a.score).slice(0,5);result.replaceChildren(el('p',t('ترشيحات حسب تطابق المجال والكلمات، وليست ترتيب جودة مختبراً.','Matches by category and keyword, not tested quality rankings.')),...a.map(({x})=>button(x.name+' · '+focus(x),()=>details(x))))}),result)};
let recoveryPending = false;
const accountRedirect = () => location.origin + location.pathname;

function authMessage(error) {
  switch (error.code) {
    case 'invalid_credentials':
      return t('تحقق من البريد وكلمة المرور. إذا نسيت كلمة المرور، اطلب رابط استعادتها.', 'Check your email and password. If you forgot your password, request a reset link.');
    case 'email_not_confirmed':
      return t('أكد بريدك من الرسالة أولًا، ثم حاول تسجيل الدخول.', 'Confirm your email using the link in your inbox, then sign in.');
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return t('بلغت الخدمة حد الطلبات مؤقتًا. حاول مرة أخرى لاحقًا.', 'The service has reached its temporary request limit. Try again later.');
    case 'email_address_not_authorized':
      return t('خدمة البريد الحالية لا تستطيع إرسال الرسالة لهذا العنوان.', 'The current email service cannot send to this address.');
    case 'weak_password':
      return t('اختر كلمة مرور أقوى.', 'Choose a stronger password.');
    default:
      return t('تعذر إكمال الطلب. حاول مرة أخرى لاحقًا.', 'The request could not be completed. Try again later.');
  }
}

function accountForm(mode, addressHint = '') {
  const signup = mode === 'signup';
  const reset = mode === 'reset';
  const recovery = mode === 'recovery';
  const title = {
    login: t('تسجيل الدخول', 'Sign in'),
    signup: t('إنشاء حساب', 'Create account'),
    reset: t('استعادة كلمة المرور', 'Reset password'),
    recovery: t('تعيين كلمة مرور جديدة', 'Set a new password')
  }[mode];

  const form = el('form');
  form.className = 'auth-form';
  const email = el('input');
  email.id = 'auth-email';
  email.name = 'email';
  email.type = 'email';
  email.dir = 'ltr';
  email.autocomplete = 'username';
  email.required = true;
  email.placeholder = 'name@example.com';

  function field(label, input) {
    const group = el('div');
    group.className = 'auth-field';
    const caption = el('label', label);
    caption.htmlFor = input.id;
    group.append(caption, input);
    return group;
  }

  function passwordField(id, label) {
    const input = el('input');
    input.id = id;
    input.name = id === 'auth-password' ? 'password' : 'password_confirmation';
    input.type = 'password';
    input.dir = 'ltr';
    input.required = true;
    input.autocomplete = signup || recovery ? 'new-password' : 'current-password';
    if (signup || recovery) input.minLength = 12;
    const group = field(label, input);
    const row = el('div');
    row.className = 'auth-password-row';
    const toggle = button(t('إظهار', 'Show'), () => {
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      toggle.textContent = visible ? t('إخفاء', 'Hide') : t('إظهار', 'Show');
      toggle.setAttribute('aria-pressed', visible);
    });
    toggle.type = 'button';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', t('إظهار أو إخفاء', 'Show or hide') + ' · ' + label);
    row.append(input, toggle);
    group.append(row);
    return {input, group};
  }

  const {input: password, group: passwordGroup} = passwordField('auth-password',
    recovery ? t('كلمة المرور الجديدة', 'New password') : t('كلمة المرور', 'Password'));
  const {input: confirmation, group: confirmationGroup} = passwordField('auth-confirmation', t('تأكيد كلمة المرور', 'Confirm password'));
  const message = el('p');
  message.className = 'auth-message';
  message.setAttribute('role', 'status');
  const submit = el('button', reset ? t('إرسال رابط الاستعادة', 'Send reset link') : title);
  submit.type = 'submit';
  submit.className = 'auth-submit';

  const panel = el('section');
  panel.className = 'auth-panel';
  const heading = el('h2', title);
  heading.id = 'auth-heading';
  const intro = {
    login: t('أدخل بريدك وكلمة المرور للدخول إلى حسابك.', 'Enter your email and password to access your account.'),
    signup: t('استخدم بريدًا يمكنك الوصول إليه لتأكيد حسابك.', 'Use an email you can access to confirm your account.'),
    reset: t('أدخل بريد حسابك وسنرسل إليه رابطًا لتعيين كلمة مرور جديدة.', 'Enter the email for your account to receive a password reset link.'),
    recovery: t('اختر كلمة مرور جديدة من 12 حرفًا على الأقل، ثم أكدها.', 'Choose a new password of at least 12 characters, then confirm it.')
  }[mode];
  panel.append(heading, el('p', intro), form);

  function switchTo(label, target) {
    const control = button(label, () => accountForm(target, email.value));
    control.type = 'button';
    control.className = 'auth-secondary';
    return control;
  }

  if (!recovery) {
    email.value = addressHint;
    form.append(field(t('البريد الإلكتروني', 'Email address'), email));
  }
  if (!reset) form.append(passwordGroup);
  if (signup || recovery) {
    form.append(confirmationGroup);
    if (signup) form.append(el('small', t('استخدم 12 حرفًا على الأقل.', 'Use at least 12 characters.')));
  }
  if (mode === 'login') {
    const forgot = switchTo(t('نسيت كلمة المرور؟', 'Forgot password?'), 'reset');
    forgot.classList.add('auth-forgot');
    form.append(forgot);
  }
  form.append(submit, message);
  if (mode === 'login') {
    const foot = el('div');
    foot.className = 'auth-footer';
    foot.append(el('span', t('جديد في AI Atlas؟', 'New to AI Atlas?')), switchTo(t('إنشاء حساب', 'Create account'), 'signup'));
    form.append(foot);
  } else if (!recovery) {
    form.append(switchTo(t('العودة إلى تسجيل الدخول', 'Back to sign in'), 'login'));
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if ((signup || recovery) && password.value !== confirmation.value) {
      message.dataset.state = 'error';
      message.textContent = t('كلمتا المرور غير متطابقتين.', 'The passwords do not match.');
      confirmation.focus();
      return;
    }
    delete message.dataset.state;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    message.textContent = t('جارٍ تنفيذ الطلب…', 'Working…');
    try {
      const address = email.value.trim();
      const credentials = { email: address, password: password.value };
      const redirectTo = accountRedirect();
      let result;
      if (signup) {
        result = await db.auth.signUp({ ...credentials, options: { emailRedirectTo: redirectTo } });
      } else if (reset) {
        result = await db.auth.resetPasswordForEmail(address, { redirectTo });
      } else if (recovery) {
        result = await db.auth.updateUser({ password: password.value });
      } else {
        result = await db.auth.signInWithPassword(credentials);
      }
      if (result.error) {
        message.dataset.state = 'error';
        message.textContent = authMessage(result.error);
        return;
      }

      password.value = '';
      confirmation.value = '';
      if (reset) {
        message.textContent = t('إذا كان البريد مرتبطًا بحساب، تحقق من صندوق الوارد والرسائل غير المرغوب فيها.', 'If this email is linked to an account, check your inbox and spam folder.');
      } else if (signup && !result.data.session) {
        message.textContent = t('تحقق من بريدك لتأكيد الحساب قبل تسجيل الدخول.', 'Check your email to confirm your account before signing in.');
      } else if (recovery) {
        recoveryPending = false;
        show(el('h2', t('تم تحديث كلمة المرور', 'Password updated')));
      } else {
        $('modal').close();
      }
    } catch (error) {
      message.dataset.state = 'error';
      message.textContent = authMessage(error);
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  };
  show(panel);
  $('modal').setAttribute('aria-labelledby', heading.id);
  (recovery ? password : email).focus();
  return email;
}

$('account').onclick = () => {
  if (!db) return show(el('p', t('خدمة الحسابات غير متاحة حاليًا.', 'Accounts are temporarily unavailable.')));
  if (recoveryPending) return accountForm('recovery');
  if (!user) return accountForm('login');
  const message = el('p');
  message.setAttribute('role', 'status');
  const signOut = button(t('تسجيل الخروج', 'Sign out'), async () => {
    signOut.disabled = true;
    try {
      const { error } = await db.auth.signOut();
      if (error) message.textContent = authMessage(error);
      else $('modal').close();
    } catch (error) {
      message.textContent = authMessage(error);
    } finally {
      signOut.disabled = false;
    }
  });
  show(el('h2', t('الحساب', 'Account')), el('p', user.email || t('تم تسجيل الدخول', 'Signed in')), signOut, message);
};
async function load(){let r=await fetch('tools.json');tools=await r.json();if(db){let d=await db.from('tools').select('*');if(!d.error&&d.data.length)tools=d.data;else $('status').textContent=t('عرض الدليل المحلي؛ قاعدة البيانات غير جاهزة أو فارغة.','Showing local directory; database unavailable or empty.')}labels()}
async function session(s){user=s?.user||null;isAdmin=false;if(user){let r=await db.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();isAdmin=!!r.data}labels();admin()}
function admin(){let a=$('admin');a.hidden=!isAdmin;a.replaceChildren();if(!isAdmin)return;let select=el('select');select.add(new Option('New tool',''));tools.forEach(x=>select.add(new Option(x.name,x.id)));let fields={};for(let k of ['id','name','url','category','category_ar','focus','description_ar','pricing']){fields[k]=el('input');fields[k].placeholder=k}select.onchange=()=>{let x=tools.find(x=>x.id===select.value)||{};for(let k in fields)fields[k].value=x[k]||''};let msg=el('p');a.append(el('h2',t('لوحة الإدارة','Admin panel')),select,...Object.values(fields),button(t('حفظ','Save'),async()=>{let x=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));if(!x.id||!x.name||!/^https:\/\//.test(x.url)||!workflows[x.category])return msg.textContent='Invalid id, name, HTTPS URL or category';let r=await db.from('tools').upsert(x);msg.textContent=r.error?r.error.message:'Saved';if(!r.error)await load()}),button(t('حذف','Delete'),async()=>{if(!select.value||!confirm('Delete this tool?'))return;let r=await db.from('tools').delete().eq('id',select.value);msg.textContent=r.error?r.error.message:'Deleted';if(!r.error){await load();admin()}}),msg)}
(async()=>{try{let c=window.ATLAS_CONFIG;if(c?.url&&c.anonKey&&window.supabase){db=supabase.createClient(c.url,c.anonKey);db.auth.onAuthStateChange((event,s)=>{if(event==='PASSWORD_RECOVERY'){recoveryPending=true;accountForm('recovery')}if(event==='SIGNED_OUT')recoveryPending=false;setTimeout(()=>session(s),0)})}await load()}catch(e){$('status').textContent='Unable to load directory: '+e.message}})();+price[0]+'/month') : t('راجع الموقع الرسمي','Check official site');
};
function renderTaskPicker() {
  const picker = $('task-picker');
  if (!picker) return;
  const select = $('atlas-task');
  const selected = select.value;
  select.replaceChildren(new Option(t('كل المهام','All tasks'),''));
  atlasTasks.forEach((row,index)=>select.add(new Option(t(row[0],row[1]),String(index))));
  select.value = selected;
  $('task-label').textContent = t('ماذا تريد أن تنجز؟','What do you want to do?');
  select.onchange = () => {
    $('search').value = '';
    $('category').value = '';
    if (onlyFav) $('fav').click();
    $('category').dispatchEvent(new Event('change'));
    $('directory').scrollIntoView({block:'start'});
  };
}

function details(tool) {
  const detail = el('div');
  detail.className = 'tool-detail';
  detail.append(toolHeader('h2', tool));
  const profile = featuredTools[tool.id];
  const grid = el('div');
  grid.className = 'profile-grid';

  function section(title, ...nodes) {
    const group = el('section');
    group.className = 'profile-section';
    group.append(el('h3', title), ...nodes);
    grid.append(group);
  }

  const description = ar && tool.description_ar && !tool.description_ar.startsWith('أداة ضمن مجال') ? tool.description_ar : '';
  const primary = el('p', focus(tool));
  section(t('الاستخدامات الأساسية', 'Main uses'), primary, ...(profile ? [el('p', ar ? profile[0] : profile[3])] : description ? [el('p', description)] : []));

  if (profile) section(t('أهم الميزات', 'Key features'), el('p', ar ? profile[1] : profile[4]));
  const inputs = toolInputs[tool.category];
  if (inputs) section(t('ماذا تجهّز قبل البدء؟', 'What to prepare'), el('p', t(...inputs)));

  const steps = el('ol');
  for (const step of (ar ? workflows : enSteps)[tool.category] || []) steps.append(el('li', step));
  if (steps.children.length) section(t('خطوات مقترحة حسب المجال', 'Suggested category workflow'), steps);

  const links = el('div');
  links.className = 'profile-links';
  links.append(link(tool));
  if (profile) {
    const help = el('a', t('الدعم والتوثيق ↗', 'Help and documentation ↗'));
    help.href = profile[2];
    help.target = '_blank';
    help.rel = 'noopener noreferrer';
    links.append(help);
  }
  section(t('الروابط والخطط', 'Links and plans'), links, el('p', t('تحقق من الخطط والأسعار والميزات المتاحة في الموقع الرسمي.', 'Check the official site for plans, pricing and available features.')));
  detail.append(grid);
  show(detail);
}

const normalizeSearch = value => value.normalize('NFKC').toLowerCase()
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').trim();

function render() {
  const words = normalizeSearch($('search').value).split(/\s+/);
  const category = $('category').value;
  const list = tools.filter(tool => {
    if (category && tool.category !== category || onlyFav && !favorites.has(tool.id)) return false;
    const text = normalizeSearch([tool.name, tool.focus, focus(tool), tool.category, tool.category_ar, tool.description_ar].join(' '));
    return words.every(word => text.includes(word));
  });
  $('count').textContent = list.length + t(' أداة', ' tools');
  $('compare').textContent = t('مقارنة', 'Compare') + ' (' + chosen.size + ')';
  const grid = $('grid');
  grid.replaceChildren();
  if (!list.length) {
    grid.append(el('p', onlyFav
      ? t('لا توجد أدوات مفضلة تطابق البحث.', 'No favorites match your search.')
      : t('لم نجد أدوات مطابقة. جرّب كلمات أخرى أو غيّر المجال.', 'No matching tools. Try different words or change the category.')));
    return;
  }
  for (const tool of list) {
    const card = el('article');
    card.className = 'card';
    const actions = el('div');
    actions.className = 'tool-actions';
    const open = button(t('التفاصيل', 'Details'), () => details(tool));
    open.className = 'tool-open';
    const favorite = favorites.has(tool.id);
    const favoriteButton = button(favorite ? '★' : '☆', () => {
      if (favorites.has(tool.id)) favorites.delete(tool.id);
      else favorites.add(tool.id);
      localStorage.atlasFavorites = JSON.stringify([...favorites]);
      render();
    });
    favoriteButton.setAttribute('aria-label', t('المفضلة', 'Favorite') + ' · ' + tool.name);
    favoriteButton.setAttribute('aria-pressed', favorite);
    const compared = chosen.has(tool.id);
    const compareButton = button(compared ? '✓' : '+', () => {
      if (chosen.has(tool.id)) chosen.delete(tool.id);
      else if (chosen.size < 4) chosen.add(tool.id);
      render();
    });
    compareButton.setAttribute('aria-label', t('المقارنة', 'Compare') + ' · ' + tool.name);
    compareButton.setAttribute('aria-pressed', compared);
    compareButton.disabled = !compared && chosen.size >= 4;
    actions.append(open, favoriteButton, compareButton);
    const specialty = el('p', focus(tool));
    specialty.className = 'tool-focus';
    card.append(toolHeader('h3', tool), specialty, actions, link(tool));
    grid.append(card);
  }
}
function labels(){document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';$('lang').textContent=ar?'EN':'عربي';$('headline').textContent=t('اكتشف عالم الذكاء الاصطناعي','Explore the world of AI');$('intro').textContent=t('ابحث وقارن واختر الأداة المناسبة لمهمتك','Discover, compare and choose tools for your task');$('search').placeholder=t('ابحث عن أداة أو مجال','Search tools or categories');$('fav').textContent=t('المفضلة','Favorites')+(onlyFav?' ✓':'');$('account').textContent=user?t('الحساب','Account'):t('تسجيل الدخول','Sign in');$('recommend').textContent=t('رشح لي أداة','Find a tool');$('disclaimer').textContent=t('دليل مستقل. المعلومات والأسعار تحتاج مراجعة دورية.','Independent directory. Features and pricing require periodic verification.');let old=$('category').value;$('category').replaceChildren(new Option(t('جميع المجالات','All categories'),''));for(let x of new Map(tools.map(x=>[x.category,x])).values())$('category').add(new Option(cat(x),x.category));$('category').value=old;render()}
$('search').oninput=render;$('category').onchange=render;$('lang').onclick=()=>{ar=!ar;localStorage.lang=ar?'ar':'en';labels()};$('theme').onclick=()=>{document.body.classList.toggle('light');localStorage.atlasTheme=document.body.classList.contains('light')?'light':'dark'};if(localStorage.atlasTheme==='light')document.body.classList.add('light');$('fav').onclick=()=>{onlyFav=!onlyFav;labels()};
$('compare').onclick=()=>{let xs=tools.filter(x=>chosen.has(x.id));if(xs.length<2)return show(el('p',t('اختر أداتين على الأقل باستخدام +','Select at least two tools using +')));let table=el('table');for(let row of [[t('الأداة','Tool'),...xs.map(x=>x.name)],[t('المجال','Category'),...xs.map(cat)],[t('التخصص','Focus'),...xs.map(focus)],[t('السعر','Pricing'),...xs.map(()=>t('غير متحقق','Unverified'))]]){let tr=el('tr');row.forEach(v=>tr.append(el('td',v)));table.append(tr)}show(el('h2',t('المقارنة','Comparison')),table)};
$('recommend').onclick=()=>{let s=$('category').cloneNode(true),q=el('input');q.placeholder=t('كلمة مفتاحية بالإنجليزية','Optional keyword');let result=el('div');show(el('h2',t('حدد مجال احتياجك','Choose your task category')),s,q,button(t('عرض المرشحات','Find matches'),()=>{let a=tools.filter(x=>!s.value||x.category===s.value).map(x=>({x,score:q.value.trim()&&x.focus.toLowerCase().includes(q.value.toLowerCase().trim())?1:0})).sort((a,b)=>b.score-a.score).slice(0,5);result.replaceChildren(el('p',t('ترشيحات حسب تطابق المجال والكلمات، وليست ترتيب جودة مختبراً.','Matches by category and keyword, not tested quality rankings.')),...a.map(({x})=>button(x.name+' · '+focus(x),()=>details(x))))}),result)};
let recoveryPending = false;
const accountRedirect = () => location.origin + location.pathname;

function authMessage(error) {
  switch (error.code) {
    case 'invalid_credentials':
      return t('تحقق من البريد وكلمة المرور. إذا نسيت كلمة المرور، اطلب رابط استعادتها.', 'Check your email and password. If you forgot your password, request a reset link.');
    case 'email_not_confirmed':
      return t('أكد بريدك من الرسالة أولًا، ثم حاول تسجيل الدخول.', 'Confirm your email using the link in your inbox, then sign in.');
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return t('بلغت الخدمة حد الطلبات مؤقتًا. حاول مرة أخرى لاحقًا.', 'The service has reached its temporary request limit. Try again later.');
    case 'email_address_not_authorized':
      return t('خدمة البريد الحالية لا تستطيع إرسال الرسالة لهذا العنوان.', 'The current email service cannot send to this address.');
    case 'weak_password':
      return t('اختر كلمة مرور أقوى.', 'Choose a stronger password.');
    default:
      return t('تعذر إكمال الطلب. حاول مرة أخرى لاحقًا.', 'The request could not be completed. Try again later.');
  }
}

function accountForm(mode, addressHint = '') {
  const signup = mode === 'signup';
  const reset = mode === 'reset';
  const recovery = mode === 'recovery';
  const title = {
    login: t('تسجيل الدخول', 'Sign in'),
    signup: t('إنشاء حساب', 'Create account'),
    reset: t('استعادة كلمة المرور', 'Reset password'),
    recovery: t('تعيين كلمة مرور جديدة', 'Set a new password')
  }[mode];

  const form = el('form');
  form.className = 'auth-form';
  const email = el('input');
  email.id = 'auth-email';
  email.name = 'email';
  email.type = 'email';
  email.dir = 'ltr';
  email.autocomplete = 'username';
  email.required = true;
  email.placeholder = 'name@example.com';

  function field(label, input) {
    const group = el('div');
    group.className = 'auth-field';
    const caption = el('label', label);
    caption.htmlFor = input.id;
    group.append(caption, input);
    return group;
  }

  function passwordField(id, label) {
    const input = el('input');
    input.id = id;
    input.name = id === 'auth-password' ? 'password' : 'password_confirmation';
    input.type = 'password';
    input.dir = 'ltr';
    input.required = true;
    input.autocomplete = signup || recovery ? 'new-password' : 'current-password';
    if (signup || recovery) input.minLength = 12;
    const group = field(label, input);
    const row = el('div');
    row.className = 'auth-password-row';
    const toggle = button(t('إظهار', 'Show'), () => {
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      toggle.textContent = visible ? t('إخفاء', 'Hide') : t('إظهار', 'Show');
      toggle.setAttribute('aria-pressed', visible);
    });
    toggle.type = 'button';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.setAttribute('aria-label', t('إظهار أو إخفاء', 'Show or hide') + ' · ' + label);
    row.append(input, toggle);
    group.append(row);
    return {input, group};
  }

  const {input: password, group: passwordGroup} = passwordField('auth-password',
    recovery ? t('كلمة المرور الجديدة', 'New password') : t('كلمة المرور', 'Password'));
  const {input: confirmation, group: confirmationGroup} = passwordField('auth-confirmation', t('تأكيد كلمة المرور', 'Confirm password'));
  const message = el('p');
  message.className = 'auth-message';
  message.setAttribute('role', 'status');
  const submit = el('button', reset ? t('إرسال رابط الاستعادة', 'Send reset link') : title);
  submit.type = 'submit';
  submit.className = 'auth-submit';

  const panel = el('section');
  panel.className = 'auth-panel';
  const heading = el('h2', title);
  heading.id = 'auth-heading';
  const intro = {
    login: t('أدخل بريدك وكلمة المرور للدخول إلى حسابك.', 'Enter your email and password to access your account.'),
    signup: t('استخدم بريدًا يمكنك الوصول إليه لتأكيد حسابك.', 'Use an email you can access to confirm your account.'),
    reset: t('أدخل بريد حسابك وسنرسل إليه رابطًا لتعيين كلمة مرور جديدة.', 'Enter the email for your account to receive a password reset link.'),
    recovery: t('اختر كلمة مرور جديدة من 12 حرفًا على الأقل، ثم أكدها.', 'Choose a new password of at least 12 characters, then confirm it.')
  }[mode];
  panel.append(heading, el('p', intro), form);

  function switchTo(label, target) {
    const control = button(label, () => accountForm(target, email.value));
    control.type = 'button';
    control.className = 'auth-secondary';
    return control;
  }

  if (!recovery) {
    email.value = addressHint;
    form.append(field(t('البريد الإلكتروني', 'Email address'), email));
  }
  if (!reset) form.append(passwordGroup);
  if (signup || recovery) {
    form.append(confirmationGroup);
    if (signup) form.append(el('small', t('استخدم 12 حرفًا على الأقل.', 'Use at least 12 characters.')));
  }
  if (mode === 'login') {
    const forgot = switchTo(t('نسيت كلمة المرور؟', 'Forgot password?'), 'reset');
    forgot.classList.add('auth-forgot');
    form.append(forgot);
  }
  form.append(submit, message);
  if (mode === 'login') {
    const foot = el('div');
    foot.className = 'auth-footer';
    foot.append(el('span', t('جديد في AI Atlas؟', 'New to AI Atlas?')), switchTo(t('إنشاء حساب', 'Create account'), 'signup'));
    form.append(foot);
  } else if (!recovery) {
    form.append(switchTo(t('العودة إلى تسجيل الدخول', 'Back to sign in'), 'login'));
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if ((signup || recovery) && password.value !== confirmation.value) {
      message.dataset.state = 'error';
      message.textContent = t('كلمتا المرور غير متطابقتين.', 'The passwords do not match.');
      confirmation.focus();
      return;
    }
    delete message.dataset.state;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    message.textContent = t('جارٍ تنفيذ الطلب…', 'Working…');
    try {
      const address = email.value.trim();
      const credentials = { email: address, password: password.value };
      const redirectTo = accountRedirect();
      let result;
      if (signup) {
        result = await db.auth.signUp({ ...credentials, options: { emailRedirectTo: redirectTo } });
      } else if (reset) {
        result = await db.auth.resetPasswordForEmail(address, { redirectTo });
      } else if (recovery) {
        result = await db.auth.updateUser({ password: password.value });
      } else {
        result = await db.auth.signInWithPassword(credentials);
      }
      if (result.error) {
        message.dataset.state = 'error';
        message.textContent = authMessage(result.error);
        return;
      }

      password.value = '';
      confirmation.value = '';
      if (reset) {
        message.textContent = t('إذا كان البريد مرتبطًا بحساب، تحقق من صندوق الوارد والرسائل غير المرغوب فيها.', 'If this email is linked to an account, check your inbox and spam folder.');
      } else if (signup && !result.data.session) {
        message.textContent = t('تحقق من بريدك لتأكيد الحساب قبل تسجيل الدخول.', 'Check your email to confirm your account before signing in.');
      } else if (recovery) {
        recoveryPending = false;
        show(el('h2', t('تم تحديث كلمة المرور', 'Password updated')));
      } else {
        $('modal').close();
      }
    } catch (error) {
      message.dataset.state = 'error';
      message.textContent = authMessage(error);
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  };
  show(panel);
  $('modal').setAttribute('aria-labelledby', heading.id);
  (recovery ? password : email).focus();
  return email;
}

$('account').onclick = () => {
  if (!db) return show(el('p', t('خدمة الحسابات غير متاحة حاليًا.', 'Accounts are temporarily unavailable.')));
  if (recoveryPending) return accountForm('recovery');
  if (!user) return accountForm('login');
  const message = el('p');
  message.setAttribute('role', 'status');
  const signOut = button(t('تسجيل الخروج', 'Sign out'), async () => {
    signOut.disabled = true;
    try {
      const { error } = await db.auth.signOut();
      if (error) message.textContent = authMessage(error);
      else $('modal').close();
    } catch (error) {
      message.textContent = authMessage(error);
    } finally {
      signOut.disabled = false;
    }
  });
  show(el('h2', t('الحساب', 'Account')), el('p', user.email || t('تم تسجيل الدخول', 'Signed in')), signOut, message);
};
async function load(){let r=await fetch('tools.json');tools=await r.json();if(db){let d=await db.from('tools').select('*');if(!d.error&&d.data.length)tools=d.data;else $('status').textContent=t('عرض الدليل المحلي؛ قاعدة البيانات غير جاهزة أو فارغة.','Showing local directory; database unavailable or empty.')}labels()}
async function session(s){user=s?.user||null;isAdmin=false;if(user){let r=await db.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();isAdmin=!!r.data}labels();admin()}
function admin(){let a=$('admin');a.hidden=!isAdmin;a.replaceChildren();if(!isAdmin)return;let select=el('select');select.add(new Option('New tool',''));tools.forEach(x=>select.add(new Option(x.name,x.id)));let fields={};for(let k of ['id','name','url','category','category_ar','focus','description_ar','pricing']){fields[k]=el('input');fields[k].placeholder=k}select.onchange=()=>{let x=tools.find(x=>x.id===select.value)||{};for(let k in fields)fields[k].value=x[k]||''};let msg=el('p');a.append(el('h2',t('لوحة الإدارة','Admin panel')),select,...Object.values(fields),button(t('حفظ','Save'),async()=>{let x=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));if(!x.id||!x.name||!/^https:\/\//.test(x.url)||!workflows[x.category])return msg.textContent='Invalid id, name, HTTPS URL or category';let r=await db.from('tools').upsert(x);msg.textContent=r.error?r.error.message:'Saved';if(!r.error)await load()}),button(t('حذف','Delete'),async()=>{if(!select.value||!confirm('Delete this tool?'))return;let r=await db.from('tools').delete().eq('id',select.value);msg.textContent=r.error?r.error.message:'Deleted';if(!r.error){await load();admin()}}),msg)}
(async()=>{try{let c=window.ATLAS_CONFIG;if(c?.url&&c.anonKey&&window.supabase){db=supabase.createClient(c.url,c.anonKey);db.auth.onAuthStateChange((event,s)=>{if(event==='PASSWORD_RECOVERY'){recoveryPending=true;accountForm('recovery')}if(event==='SIGNED_OUT')recoveryPending=false;setTimeout(()=>session(s),0)})}await load()}catch(e){$('status').textContent='Unable to load directory: '+e.message}})();
