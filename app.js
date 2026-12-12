'use strict';
const $=id=>document.getElementById(id), el=(tag,txt)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x};
const preferences = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Storage may be blocked. */ }
  }
};
function storedFavorites() {
  try {
    const data = JSON.parse(preferences.get('atlasFavorites') || '[]');
    return new Set(Array.isArray(data) ? data.filter(value => typeof value === 'string') : []);
  } catch {
    return new Set();
  }
}
let ar=preferences.get('lang')!=='en', tools=[], chosen=new Set(), favorites=storedFavorites(), onlyFav=false, db=null,user=null,isAdmin=false;
let snapshotIds = new Set();
let previewIds = new Set();
let previewCredits = {};
let officialIcons = {};
let localIcons = {};
let vectorIcons = {};
function attachPreview(image, id, unavailable) {
  const path = 'assets/previews/' + encodeURIComponent(id) + '.webp';
  // A transient failure belongs to this element, never to the approved manifest.
  image.onerror = () => {
    image.onerror = unavailable;
    image.src = path;
  };
  image.src = path + '?v=' + previewCredits[id].sha256.slice(0, 16);
}
async function loadPreviewManifest() {
  try {
    const response = await fetch('./assets/previews/manifest.json?v=visual-11', { cache: 'no-cache' });
    if (!response.ok) return;
    const manifest = await response.json();
    if (manifest.version !== 3 || !Array.isArray(manifest.tools)) return;
    previewCredits = manifest.credits || {};
    officialIcons = manifest.logos || {};
    localIcons = manifest.localLogos || {};
    vectorIcons = manifest.vectorLogos || {};
    previewIds = new Set(manifest.tools.filter(id => typeof id === 'string' && Object.hasOwn(previewCredits, id) && /^[a-f0-9]{64}$/.test(previewCredits[id]?.sha256)));
  } catch { /* Covers and neutral marks remain available offline. */ }
}

function visualHttps(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

const t=(a,b)=>ar?a:b, cat=x=>ar?x.category_ar:x.category;
const workflows={Chat:['حدد السؤال والسياق','اطلب إجابة أو مثالاً','راجع الحقائق والمصادر'],Research:['حدد سؤال البحث','ابحث عن الدراسات والكلمات المفتاحية','راجع المصادر الأصلية'],Images:['صف الصورة المطلوبة','اختر الإعدادات المتاحة وجرب','راجع النتيجة وحقوق الاستخدام'],Video:['جهز وصف المشهد أو ملفاً تملك حقوقه','جرب إعدادات الفيديو المتاحة','راجع المقطع قبل التصدير'],Code:['حدد المشكلة وبيئة العمل','اطلب اقتراحاً للكود','اختبر الكود وراجع الأمان'],Writing:['أدخل مسودة غير حساسة','حدد الجمهور والنبرة','راجع الصياغة بنفسك'],Audio:['جهز نصاً أو تسجيلاً مصرحاً به','اختر ميزة الصوت المناسبة','راجع الجودة والحقوق'],Design:['حدد الهدف والمقاس','أنشئ مسودة تصميم','راجع النصوص والتنسيق'],Productivity:['حدد المهمة','جرب الميزة على بيانات غير حساسة','راجع النتائج قبل اعتمادها'],Learning:['حدد المفهوم الذي تريد تعلمه','اطلب شرحاً وتمريناً','تحقق من فهمك بحل مستقل'],Data:['جهز بيانات غير حساسة','حدد سؤال التحليل','تحقق من الحسابات والنتائج']};
const enSteps={Chat:['Define your question and context','Request an answer or example','Verify facts and sources'],Research:['Define a research question','Search for papers and keywords','Check original sources'],Images:['Describe the desired image','Try available settings','Review output and usage rights'],Video:['Prepare a scene description or authorized asset','Try available video settings','Review before exporting'],Code:['Define the problem and environment','Request a code suggestion','Test and review security'],Writing:['Enter a non-sensitive draft','Specify audience and tone','Review the wording'],Audio:['Prepare authorized text or audio','Choose the relevant audio feature','Check quality and rights'],Design:['Define goal and dimensions','Create a design draft','Review layout and text'],Productivity:['Define the task','Try with non-sensitive data','Review before adopting'],Learning:['Choose a concept','Request an explanation and practice','Solve independently to check understanding'],Data:['Prepare non-sensitive data','Define an analysis question','Verify calculations and results']};
function button(label,fn){let b=el('button',label);b.onclick=fn;return b}
function show(...nodes) {
  const modal = $('modal');
  const heading = nodes.find(node => node?.tagName === 'H2');
  if (heading) {
    heading.id ||= 'atlas-dialog-heading';
    modal.setAttribute('aria-labelledby', heading.id);
  } else modal.removeAttribute('aria-labelledby');
  $('content').replaceChildren(...nodes);
  if (!modal.open) modal.showModal();
}
$('close').onclick=()=>$('modal').close();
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
const focus = tool => ar ? tool.focus_ar || toolFocus.get(tool.focus) || tool.focus : tool.focus;

function brandImage(tool) {
  const words = tool.name.match(/[\p{L}\p{N}]+/gu) || [];
  const initials = words.slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  const badge = el('span', initials || '◈');
  badge.className = 'logo';
  badge.translate = false;
  badge.setAttribute('aria-hidden', 'true');
  const known = Object.hasOwn(officialIcons, tool.id) && visualHttps(officialIcons[tool.id]);
  const vector = Object.hasOwn(vectorIcons, tool.id);
  const icons = vector ? vectorIcons : localIcons;
  const local = Object.hasOwn(icons, tool.id) &&
    new URL('assets/logos/' + encodeURIComponent(tool.id) + (vector ? '.svg' : '.webp') +
      '?v=' + icons[tool.id].slice(0,16), document.baseURI).href;
  const site = visualHttps(tool.url);
  const url = site ? new URL(site) : null;
  // A repository host's favicon identifies the host rather than the listed project.
  const publisher = url?.hostname !== 'github.com' ? url : null;
  const directoryIcon = publisher && 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(publisher.hostname);
  const candidates = [...new Set([local, known, publisher?.origin && publisher.origin + '/favicon.ico', directoryIcon].filter(Boolean))];
  if (!candidates.length) return badge;
  const image = el('img');
  image.alt = '';
  image.width = 48;
  image.height = 48;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  let index = 0;
  const next = () => {
    index += 1;
    if (index < candidates.length) image.src = candidates[index];
    else image.remove();
  };
  image.onload = () => {
    if (candidates[index] === directoryIcon && image.naturalWidth <= 16) next();
    else {
      if (badge.firstChild?.nodeType === Node.TEXT_NODE) badge.firstChild.remove();
      badge.classList.add('has-image');
      if (image.naturalWidth > 2 * image.naturalHeight) badge.classList.add('wide-logo');
    }
  };
  image.onerror = next;
  image.src = candidates[index];
  badge.append(image);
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

const atlasTasks = [["تلخيص مستند","Summarize a document","chatgpt claude gemini notebooklm"],["البحث عن مصادر","Find sources","perplexity elicit consensus semantic-scholar scite"],["تصميم عرض","Design a presentation","canva gamma beautiful-ai pitch slidesai"],["إنشاء صور","Generate images","midjourney adobe-firefly ideogram leonardo-ai recraft"],["صناعة فيديو","Create video","runway pika luma kling synthesia heygen"],["تعليق صوتي","Create narration","elevenlabs murf fliki"],["مساعدة برمجية","Get coding help","cursor github-copilot windsurf replit continue"],["تحليل جدول","Analyze a spreadsheet","julius-ai rows tableau power-bi hex"],["تصحيح الكتابة","Proofread writing","grammarly languagetool prowritingaid quillbot"],["تعلّم ومراجعة","Study and review","notebooklm quizlet khan-academy photomath duolingo"],["تنظيم العمل","Organize work","notion-ai clickup asana taskade monday"],["إزالة ضوضاء الصوت","Clean audio","auphonic krisp adobe-podcast"]];
const taskTags = tool => atlasTasks.filter(row => row[2].split(' ').includes(tool.id));
const verifiedPrice = tool => Object.hasOwn(atlasPricing, tool.id) ? atlasPricing[tool.id] : undefined;
const priceSummary = tool => {
  const price = verifiedPrice(tool);
  return price ? t((price[3]?'مجاني · ':'')+price[2]+' بـ '+price[0]+' دولار/شهر',(price[3]?'Free · ':'')+price[2]+' at USD '+price[0]+'/month') : t('راجع الموقع الرسمي','Check official site');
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

let intelligenceCatalog;
let intelligenceGraph;
function directoryGraph() {
  if (intelligenceCatalog !== tools) {
    intelligenceGraph = atlasIntelligence.graph(tools, tool => ({
      tasks: taskTags(tool), price: verifiedPrice(tool), evidence: atlasFilters.get(tool)
    }));
    intelligenceCatalog = tools;
  }
  return intelligenceGraph;
}

function details(tool) {
  atlasExperience.remember(tool);
  const detail = el('div');
  detail.className = 'tool-detail';
  detail.append(toolHeader('h2', tool));

  if (previewIds.has(tool.id)) {
    const frame = el('div');
    frame.className = 'tool-detail-preview-frame';
    const image = el('img');
    image.className = 'tool-detail-preview';
    image.alt = t('معاينة المنتج ', 'Product preview for ') + tool.name;
    image.loading = 'lazy';
    image.decoding = 'async';
    const zoom = button(t('تكبير الواجهة ⤢', 'Enlarge preview ⤢'), () => {
      const enlarged = frame.classList.toggle('is-zoomed');
      zoom.setAttribute('aria-pressed', String(enlarged));
      zoom.textContent = enlarged
        ? t('إغلاق التكبير ✕', 'Close enlarged preview ✕')
        : t('تكبير الواجهة ⤢', 'Enlarge preview ⤢');
    });
    zoom.className = 'tool-detail-preview-zoom';
    zoom.setAttribute('aria-pressed', 'false');
    frame.append(image, zoom);
    const credit = previewCredits[tool.id];
    const attribution = el('small');
    attribution.className = 'atlas-preview-credit';
    const source = el('a', t('مصدر المعاينة', 'Preview source'));
    source.href = visualHttps(credit.source);
    const license = el('a', credit.license);
    license.href = visualHttps(credit.licenseUrl);
    attribution.append(source, document.createTextNode(' · ' + credit.author + ' · ' + credit.date + ' · '),
      license, document.createTextNode(t(' · تغيير الحجم والتحويل إلى WebP', ' · Resized and converted to WebP')));
    attachPreview(image, tool.id, () => { frame.remove(); attribution.remove(); });
    detail.append(frame, attribution);
  }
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

  const description = ar ? (tool.description_ar && !tool.description_ar.startsWith('أداة ضمن مجال') ? tool.description_ar : '') :
    (tool.description_en || '');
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
  const direct = el('a', t('صفحة الأداة ↗', 'Tool page ↗'));
  if (snapshotIds.has(tool.id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tool.id)) {
    direct.href = `./${ar ? 'ar' : 'en'}/tools/${tool.id}/`;
  } else {
    const address = new URL('./', location.href);
    address.searchParams.set('tool', tool.id);
    direct.href = address.href;
  }
  direct.target = '_blank';
  direct.rel = 'noopener noreferrer';
  links.append(direct);
  const alternatives = directoryGraph().related(tool.id).map(edge => edge.node.tool);
  const graphEvidence = directoryGraph().nodes.get(tool.id);
  const trust = el('div');
  const verified = graphEvidence?.price;
  trust.append(el('p', verified ? t('تمت مراجعة السعر: ', 'Price checked: ') + verified[4] :
    t('السعر غير موثّق في الدليل.', 'Pricing is unverified in the directory.')));
  if (verified) {
    const source = el('a', t('مصدر السعر الرسمي', 'Official price source'));
    source.href = verified[1];
    trust.append(source);
    if (verified[5]) trust.append(el('p', t(verified[5], verified[6])));
  }
  trust.append(el('p', t('الخصوصية والتكاملات: لا يوجد تحقق مسجل.', 'Privacy and integrations: no verification recorded.')));
  if (tool.verification) {
    const documented = el('a', t('وثائق المشروع الرسمية', 'Official project documentation'));
    documented.href = tool.verification.source;
    trust.append(el('p', t('رُوجع المصدر في ', 'Source reviewed on ') + tool.verification.checked), documented);
    if (tool.verification.code_license) trust.append(el('p',
      t('رخصة كود المشروع: ', 'Project code license: ') + tool.verification.code_license));
  }
  const report = el('a', t('أبلغ عن معلومة خاطئة', 'Report incorrect information'));
  report.href = './community.html';
  trust.append(report);
  section(t('حالة المعلومات', 'Information status'), trust);
  if(alternatives.length){
    const related = el('ul');
    for(const candidate of alternatives.slice(0,3)){
      const item = el('li');
      item.append(button(candidate.name,()=>details(candidate)));
      related.append(item);
    }
    section(t('بدائل من المجال نفسه','Alternatives in this category'),related);
  }
  if (price) {
    const official = el('a', t('الأسعار الرسمية ↗', 'Official pricing ↗'));
    official.href = price[1];
    official.target = '_blank';
    official.rel = 'noopener noreferrer';
    links.append(official);
    const date = el('time', price[4]);
    date.dateTime = price[4];
    section(t('السعر المعلن','Published pricing'), el('p', priceSummary(tool)),
      ...(price[5] ? [el('p', t(price[5], price[6]))] : []),
      el('small', t('آخر تحقق من السعر ', 'Pricing last checked ') ), date);
  }
  if (profile) {
    const help = el('a', t('الدعم والتوثيق ↗', 'Help and documentation ↗'));
    help.href = profile[2];
    help.target = '_blank';
    help.rel = 'noopener noreferrer';
    links.append(help);
  }
  section(t('الروابط والخطط', 'Links and plans'), links, el('p', t('تحقق من الخطط والأسعار والميزات المتاحة في الموقع الرسمي.', 'Check the official site for plans, pricing and available features.')));
  const evidence = atlasFilters.describe(tool);
  if (evidence) section(t('اللغة والمنصات', 'Language and platforms'), evidence);
  detail.append(grid, button(t('اعثر على بديل مجاني', 'Find a free alternative'), () => atlasDiscovery.discoverAlternatives(tool)));
  if (enSteps[tool.category]?.length) detail.append(atlasExperience.trial(tool));
  show(detail);
}

const normalizeSearch = value => value.normalize('NFKC').toLowerCase()
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').trim();

const CARD_BATCH = 12;
let directoryFilter = null;
let directoryLimit = CARD_BATCH;
let mountedCards = new Map();
let mountedLanguage;
let lastRanker;
let lastRankedTools;
let lastRankedQuery;
let lastRanking = new Map();

function rankDirectory(query) {
  if (lastRanker !== atlasScoreV3 || lastRankedTools !== tools || lastRankedQuery !== query) {
    lastRanker = atlasScoreV3;
    lastRankedTools = tools;
    lastRankedQuery = query;
    lastRanking = new Map(tools.map(tool => [tool, atlasScoreV3(tool, query)]));
  }
  return lastRanking;
}

function refreshDirectoryRanking() {
  lastRanker = null;
  render();
}

function render() {
  const query = $('search').value.trim();
  const category = $('category').value;
  const task = $('atlas-task')?.value;
  const taskRow = task ? atlasTasks[Number(task)] : null;
  const advanced = atlasFilters.state();
  const filters = JSON.stringify([query, category, task, onlyFav, ...advanced]);
  if (filters !== directoryFilter) {
    directoryFilter = filters;
    directoryLimit = CARD_BATCH;
  }
  const scored = query ? rankDirectory(query) : null;
  const list = tools.filter(tool =>
    (!taskRow || taskTags(tool).includes(taskRow)) &&
    (!category || tool.category === category) &&
    (!onlyFav || favorites.has(tool.id)) && atlasFilters.accepts(tool, advanced) &&
    (!scored || scored.get(tool) > 0)
  );
  if (scored) list.sort((a, b) => scored.get(b) - scored.get(a));
  $('count').textContent = list.length + t(' أداة', ' tools');
  $('compare').textContent = t('مقارنة', 'Compare') + ' (' + chosen.size + ')';
  const grid = $('grid');
  grid.removeAttribute('aria-busy');
  const more = $('directory-more');
  more.hidden = directoryLimit >= list.length;
  more.textContent = t('عرض أدوات أخرى', 'Show more tools') + ` · ${Math.min(directoryLimit, list.length)} / ${list.length}`;
  more.onclick = () => {
    const firstNew = directoryLimit;
    directoryLimit += CARD_BATCH;
    render();
    grid.children[firstNew]?.querySelector('.tool-open')?.focus();
  };
  if (!list.length) {
    mountedCards.clear();
    grid.replaceChildren(el('p', onlyFav
      ? t('لا توجد أدوات مفضلة تطابق البحث.', 'No favorites match your search.')
      : t('لم نجد أدوات مطابقة. جرّب كلمات أخرى أو غيّر المجال.', 'No matching tools. Try different words or change the category.')));
    return;
  }
  const next = new Map();
  const keep = new Set();
  for (const [index, tool] of list.slice(0, directoryLimit).entries()) {
    const node = mountedLanguage === ar && mountedCards.get(tool);
    const card = node || createToolCard(tool);
    refreshCardActions(card, tool);
    next.set(tool, card);
    keep.add(card);
    if (grid.children[index] !== card) grid.insertBefore(card, grid.children[index] || null);
  }
  for (const child of [...grid.children]) if (!keep.has(child)) child.remove();
  mountedCards = next;
  mountedLanguage = ar;
}

function refreshCardActions(card, tool) {
  const favorite = favorites.has(tool.id);
  const saved = card.querySelector('[data-action=favorite]');
  saved.textContent = favorite ? '★' : '☆';
  saved.setAttribute('aria-pressed', favorite);
  const compared = chosen.has(tool.id);
  const compare = card.querySelector('[data-action=compare]');
  compare.textContent = compared ? '✓' : '+';
  compare.setAttribute('aria-pressed', compared);
  compare.disabled = !compared && chosen.size >= 4;
}

function createToolCard(tool) {
  const card = el('article');
  card.className = 'card';
  const actions = el('div');
  actions.className = 'tool-actions';
  const open = button(t('التفاصيل', 'Details'), () => details(tool));
  open.className = 'tool-open';
  const favoriteButton = button('☆', () => {
    if (favorites.has(tool.id)) favorites.delete(tool.id);
    else favorites.add(tool.id);
    preferences.set('atlasFavorites', JSON.stringify([...favorites]));
    render();
  });
  favoriteButton.dataset.action = 'favorite';
  favoriteButton.setAttribute('aria-label', t('المفضلة', 'Favorite') + ' · ' + tool.name);
  const compareButton = button('+', () => {
    if (chosen.has(tool.id)) chosen.delete(tool.id);
    else if (chosen.size < 4) chosen.add(tool.id);
    render();
  });
  compareButton.dataset.action = 'compare';
  compareButton.setAttribute('aria-label', t('المقارنة', 'Compare') + ' · ' + tool.name);
  actions.append(open, favoriteButton, compareButton);
  card.classList.add('atlas-tool-v2');
  card.dataset.category = tool.category;
  const cover = el('div');
  cover.className = 'atlas-tool-cover has-preview';
  if (previewIds.has(tool.id)) {
    const preview = el('img');
    preview.className = 'atlas-tool-preview';
    preview.alt = '';
    preview.loading = 'lazy';
    preview.decoding = 'async';
    preview.width = 1024;
    preview.height = 576;
    attachPreview(preview, tool.id, () => preview.replaceWith(atlasCoverArt(tool)));
    cover.append(preview);
  } else {
    cover.append(atlasCoverArt(tool));
  }
  cover.append(toolHeader('h3', tool));

  const profile = featuredTools[tool.id];
  const price = verifiedPrice(tool);

  const pricing = el('div');
  pricing.className = 'atlas-tool-price';

  if (price?.[3] === true) {
    pricing.textContent = t(
      '● تتوفر خطة مجانية',
      '● Free plan available'
    );
    pricing.dataset.plan = 'free';
  } else if (price?.[3] === false) {
    pricing.textContent = t(
      '● اشتراك مدفوع',
      '● Paid subscription'
    );
    pricing.dataset.plan = 'paid';
  } else {
    pricing.textContent = t(
      '● تحقق من الخطط',
      '● Check pricing'
    );
    pricing.dataset.plan = 'unknown';
  }

  const description = el('p',
    profile
      ? t(profile[0], profile[3])
      : t(tool.description_ar && tool.verification ? tool.description_ar : focus(tool), tool.description_en || focus(tool))
  );

  description.className = 'atlas-tool-description';

  const tags = el('div');
  tags.className = 'atlas-tool-tags';

  const labels = [
    cat(tool),
    ...taskTags(tool).map(row => t(row[0], row[1]))
  ];

  [...new Set(labels)].slice(0, 3).forEach(label => {
    tags.append(el('span', label));
  });

  const website = link(tool);
  website.classList.add('atlas-tool-website');

  card.append(
    cover,
    pricing,
    description,
    tags,
    actions,
    website
  );

  return card;
}
const promptLibrary = [
  ['المشاريع','Projects','خطط لمشروع','Plan a project','حوّل [الهدف] إلى ثلاث مراحل. لكل مرحلة اذكر المدخل والمخرج واختبار قبول. افترض ميزانية [الميزانية].','Break [goal] into three stages. Give each one an input, output and acceptance test. Assume a budget of [budget].'],
  ['البحث','Research','افحص الأدلة','Review evidence','قارن [المصدر الأول] و[المصدر الثاني]. اربط كل استنتاج بفقرة أو رقم في المصدر وسجّل أي اختلاف بلا تخمين.','Compare [first source] and [second source]. Link every conclusion to a passage or figure and identify discrepancies without guessing.'],
  ['الفيديو','Video','خطة مشاهد','Storyboard a video','حوّل [النص] إلى مشاهد مدتها [المدة]. اقترح لقطة وتعليقًا وملفات مطلوبة لكل مشهد.','Turn [script] into shots for [duration]. Suggest one shot, narration and required assets for each scene.'],
  ['الدراسة','Study','مراجعة درس','Review a lesson','اشرح [الموضوع] لطالب في [الصف]. أعطني مثالًا ثم ثلاثة أسئلة قصيرة، واعرض الإجابات في النهاية.','Explain [topic] for a student in [grade]. Give one example, then three questions with answers at the end.'],
  ['الكتابة','Writing','مراجعة مسودة','Review a draft','راجع [المسودة] للجمهور [الجمهور]. حافظ على المعنى، واقترح ثلاثة تعديلات مع سبب كل تعديل.','Review [draft] for [audience]. Preserve the meaning and suggest three edits with reasons.'],
  ['التصميم','Design','تخطيط عرض','Plan a presentation','خطط لعرض من [عدد] شرائح عن [الموضوع]. اقترح عنوانًا ونقطة رئيسية ورسمًا توضيحيًا لكل شريحة.','Plan [number] slides about [topic]. Suggest a title, one key point, and a visual for each slide.'],
  ['البرمجة','Coding','مراجعة كود','Review code','راجع [الكود] بحثًا عن أخطاء منطقية. صف أثر كل خطأ واقترح إصلاحًا واختبارًا.','Review [code] for logic errors. Describe the impact, suggest a fix, and propose a test.'],
  ['البحث','Research','تلخيص مصدر','Summarize a source','لخّص [المصدر] في خمس نقاط. ميّز بين استنتاجات المصدر والأسئلة التي تحتاج إلى تحقق.','Summarize [source] in five points. Separate its conclusions from questions requiring verification.']
];

let learningModule;
function loadLearningModule() {
  learningModule ??= import('./atlas-learning-content.js?v=11.4').catch(error => { learningModule = null; throw error; });
  return learningModule;
}

async function openPromptLibrary() {
  const heading = el('h2', t('مكتبة أوامر أطلس','Atlas Prompt Library'));
  const panel = el('div');
  panel.className = 'atlas-prompt-library';
  panel.append(el('p', t('جارٍ تحميل القوالب…', 'Loading templates…')));
  show(heading, panel);
  let content;
  try { content = await loadLearningModule(); }
  catch {
    panel.replaceChildren(el('p', t('تعذّر تحميل المكتبة.', 'The library could not load.')), button(t('جرّب مجددًا', 'Retry'), openPromptLibrary));
    return;
  }
  if (!panel.isConnected || !$('modal').open) return;
  const records = [...promptLibrary, ...content.supplementalPrompts];
  const search = el('input');
  search.type = 'search';
  search.setAttribute('aria-label', t('ابحث عن أمر', 'Search prompts'));
  search.placeholder = t('ابحث بعنوان أو مهمة', 'Search by task or title');
  const category = el('select');
  category.setAttribute('aria-label', t('تصنيف الأوامر', 'Prompt category'));
  category.add(new Option(t('كل التصنيفات', 'All categories'), ''));
  for (const [english, arabic] of new Map(records.map(row => [row[1],row[0]]))) category.add(new Option(t(arabic,english),english));
  const count = el('p');
  count.setAttribute('aria-live', 'polite');
  const results = el('div');
  results.className = 'atlas-prompt-results';
  const editorPanel = el('section');
  editorPanel.hidden = true;
  const more = button(t('اعرض قوالب أخرى', 'Show more prompts'), () => { limit += 12; drawNames(); });
  let limit = 12;

  function drawNames() {
    const query = normalizeSearch(search.value);
    const rows = records.filter(row => (!category.value || category.value === row[1]) &&
      (!query || normalizeSearch(row.join(' ')).includes(query)));
    count.textContent = new Intl.NumberFormat(ar ? 'ar-OM' : 'en').format(rows.length) +
      t(' قالبًا مطابقًا', ' matching templates');
    results.replaceChildren();
    for (const row of rows.slice(0,limit)) {
      const item = button(t(row[2],row[3]), () => edit(row));
      item.append(el('small', t(row[0],row[1])));
      results.append(item);
    }
    more.hidden = rows.length <= limit;
    if (!rows.length) results.append(el('p',t('لم نجد أوامر مطابقة.','No matching prompts.')));
  }

  function edit(row) {
    const name = t(row[2],row[3]);
    const template = t(row[4],row[5]);
    const variables = el('div');
    variables.className = 'atlas-prompt-variables';
    const editor = el('textarea');
    editor.value = template;
    editor.maxLength = 5000;
    editor.rows = 6;
    editor.setAttribute('aria-label', name);
    const state = el('p');
    state.setAttribute('role','status');
    const diagnostics = el('p');
    function updateDiagnostics() {
      const { variables, differingLimits } = content.promptWarnings(editor.value);
      const notices = [];
      if (variables) notices.push(t('حقول لم تُملأ: ', 'Unfilled fields: ') + variables);
      if (differingLimits) notices.push(t('راجع حدود الطول المختلفة.', 'Review the differing length limits.'));
      diagnostics.textContent = notices.join(' · ');
      diagnostics.hidden = !notices.length;
    }
    const values = new Map();
    for (const token of content.promptVariables(template)) {
      const input = el('input');
      input.maxLength = 600;
      const label = el('label', token.slice(1,-1));
      input.oninput = () => values.set(token, input.value);
      label.append(input);
      variables.append(label);
    }
    if (variables.children.length) {
      variables.append(button(t('املأ الحقول في النص', 'Fill fields in prompt'), () => {
        editor.value = content.applyVariables(editor.value, values).slice(0, editor.maxLength);
        updateDiagnostics();
      }));
    }
    editor.oninput = updateDiagnostics;
    const baseline = el('select');
    baseline.setAttribute('aria-label',t('نسخة البرومبت للمقارنة','Prompt version to compare'));
    const reference = el('textarea');
    reference.readOnly = true;
    reference.rows = 6;
    reference.hidden = true;
    reference.setAttribute('aria-label',t('نص النسخة الأخرى','Other prompt version'));
    const key = 'atlas-v6-prompts';
    function refreshVersions() {
      baseline.replaceChildren(new Option(t('قارن بنسخة محفوظة', 'Compare with a saved version'), ''),
        new Option(t('القالب الأصلي', 'Original template'), 'original'));
      personalList(key).filter(value => typeof value === 'string').forEach((value, i) =>
        baseline.add(new Option((i+1) + ' · ' + value.split('\n')[0].slice(0, 68), String(i))));
      reference.hidden = true;
    }
    baseline.onchange = () => {
      reference.hidden = !baseline.value;
      reference.value = baseline.value === 'original' ? template :
        personalList(key).filter(value => typeof value === 'string')[Number(baseline.value)] || '';
    };
    const actions = el('div');
    actions.className = 'bar';
    actions.append(button(t('نسخ الأمر','Copy prompt'), async () => {
      try { await navigator.clipboard.writeText(editor.value); state.textContent = t('تم النسخ.','Copied.'); }
      catch { editor.focus(); editor.select(); state.textContent = t('النص محدد للنسخ.', 'Text selected for copying.'); }
    }), button(t('احفظ هذه النسخة', 'Save this version'), () => {
      const value = editor.value.trim();
      if (!value) return editor.focus();
      try {
        const saved = personalList(key).filter(item => typeof item === 'string');
        if (!saved.includes(value) && saved.length >= 30) {
          state.textContent = t('اكتمل الحد المحلي (30 نسخة). صدّر النسخة قبل المتابعة.', 'Local storage has 30 versions. Export this version before continuing.');
          return;
        }
        localStorage.setItem(key, JSON.stringify([value, ...saved.filter(item => item !== value)]));
        refreshVersions();
        state.textContent = t('حُفظت النسخة على جهازك.', 'Version saved on this device.');
      } catch { state.textContent = t('تعذّر الحفظ على هذا الجهاز.', 'Local save failed.'); }
    }), button(t('صدّر نصًا', 'Export text'), () => {
      const url = URL.createObjectURL(new Blob([editor.value], {type:'text/plain;charset=utf-8'}));
      const download = el('a');
      download.href = url;
      download.download = 'atlas-prompt.txt';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
    const editors = el('div');
    editors.className = 'atlas-prompt-editors';
    editors.append(editor,reference);
    editorPanel.replaceChildren(el('h3', name), variables, baseline, editors, diagnostics, actions, state);
    editorPanel.hidden = false;
    refreshVersions();
    updateDiagnostics();
    editor.focus();
  }

  search.oninput = category.onchange = () => { limit = 12; drawNames(); };
  panel.replaceChildren(search, category, count, results, more, editorPanel);
  drawNames();
  search.focus();
}
const promptNav = $('atlas-prompts');
if (promptNav) promptNav.onclick = openPromptLibrary;

const atlasFlows = [
  ['study','مراجعة درس','Study a lesson','شرح الدرس | جهّز ملخصك واطلب شرح أهم ثلاث أفكار مع مثال. | اختبار الفهم | اطلب أسئلة قصيرة وأجب عنها قبل مراجعة الحل. | مراجعة الأخطاء | أعد حل الأسئلة التي أخطأت فيها بعد مراجعة المفهوم.','Explain | Ask for the three main ideas and an example. | Practice | Answer short questions before viewing solutions. | Review | Revisit concepts behind your mistakes.','chatgpt claude notebooklm'],
  ['slides','إعداد عرض تقديمي','Build a presentation','تحديد الهدف | حدّد الجمهور والمدة والرسالة الرئيسية. | كتابة مخطط | اطلب عنوانًا وفكرة واحدة لكل شريحة. | التصميم والمراجعة | صمّم الشرائح وتحقق من صحة الأرقام والمصادر.','Set the goal | Define audience, duration and the main message. | Outline | Ask for a title and one idea per slide. | Design and verify | Design the slides and check figures and sources.','chatgpt canva gamma'],
  ['site','إنشاء موقع بسيط','Build a simple website','التخطيط | اكتب هدف الموقع والصفحات التي يحتاجها الزائر. | بناء نموذج | أنشئ صفحة أولية ثم جرّب التنقل على الهاتف. | الاختبار والنشر | افحص الروابط والتباين ثم انشر النسخة التي اختبرتها.','Plan | List the site goals and pages visitors need. | Prototype | Build a page and test navigation on mobile. | Test and publish | Check links and contrast before deployment.','cursor replit framer']
];
function openAtlasWorkflows() {
  const picker = el('select');
  picker.setAttribute('aria-label',t('اختر مسار عمل','Choose a workflow'));
  const flows = new Map(atlasFlows.map(([id, arabic, english, arSteps, enSteps, ids]) => {
    const parts = t(arSteps, enSteps).split(' | ');
    const steps = [];
    for (let i = 0; i < parts.length; i += 2) steps.push({name:parts[i], instruction:parts[i + 1]});
    return [id, {id, title:t(arabic, english), category:{study:'Learning', slides:'Design', site:'Code'}[id], steps, ids:ids.split(' ')}];
  }));
  for (const flow of flows.values()) picker.add(new Option(flow.title, flow.id));
  const libraryStatus = el('p');
  libraryStatus.setAttribute('role', 'status');
  import('./atlas-workflow-library.js?v=1').then(({workflowLibrary}) => {
    for (const recipe of workflowLibrary) {
      const title = t(...recipe.title);
      flows.set(recipe.id, {id:recipe.id, title, category:recipe.category, ids:[],
        steps:recipe.steps.map(pair => ({name:t(...pair)}))});
      picker.add(new Option(title, recipe.id));
    }
  }).catch(() => {
    libraryStatus.textContent = t('تعذّر تحميل المسارات الإضافية.', 'Additional workflows could not load.');
  });
  const body = el('div');
  body.className = 'profile-grid';
  picker.onchange = () => {
    const flow = flows.get(picker.value);
    const indicators=[];
    const progress=el('p');
    progress.setAttribute('role','status');
    const update=()=>{progress.textContent=indicators.filter(input=>input.checked).length+' / '+indicators.length+' '+t('خطوات مكتملة','steps completed')};
    body.replaceChildren();
    for (const [i, step] of flow.steps.entries()) {
      const item=el('section');
      item.className='profile-section';
      const key='atlas-flow:'+flow.id+':'+(i * 2);
      const check=el('input');
      check.type='checkbox';
      check.checked=preferences.get(key)==='1';
      check.onchange=()=>{preferences.set(key,check.checked?'1':'0');update()};
      indicators.push(check);
      const caption=el('label');
      caption.append(check,document.createTextNode(t(' اكتملت الخطوة',' Step complete')));
      item.append(el('h3',(i+1)+'. '+step.name));
      if (step.instruction) item.append(el('p',step.instruction));
      item.append(caption);
      body.append(item);
    }
    const resources=el('section');
    resources.className='profile-section';
    resources.append(el('h3',t('أدوات مقترحة','Suggested tools')));
    for(const id of flow.ids){
      const tool=tools.find(candidate=>candidate.id===id);
      if(tool)resources.append(button(tool.name,()=>details(tool)));
    }
    const edit = button(t('استخدم المسار في مشروع', 'Use workflow in a project'), () => flowBuilder.open({
      title: flow.title, steps: flow.steps.map((step, i) => ({
        id: flow.id + '-' + (i + 1), title:step.name, input:step.instruction || '',
        category:flow.category, done:indicators[i].checked
      }))
    }));
    if (resources.children.length > 1) body.append(resources);
    body.append(progress,edit);
    update();
  };
  picker.onchange();
  show(el('h2',t('مسارات عمل أطلس','Atlas Workflows')),
    button(t('افتح محرر سير العمل', 'Open workflow builder'), () => flowBuilder.open()), picker, libraryStatus, body);
}
const workflowNav=$('atlas-workflows');
if(workflowNav)workflowNav.onclick=openAtlasWorkflows;

function personalList(key) {
  try {
    const list=JSON.parse(preferences.get(key)||'[]');
    return Array.isArray(list)?list:[];
  } catch { return []; }
}
function openSharedCollection() {
  if (location.hash.length > 4096) return false;
  const hash = location.hash.slice(1);
  let data;
  try {
    if (hash.startsWith('list=')) {
      const match = /^list=([^/]*)\/([^/]*)$/.exec(hash);
      if (!match) return false;
      data = { name: decodeURIComponent(match[1]), tools: match[2] ? match[2].split(',') : [] };
    } else {
      const encoded = new URLSearchParams(hash).get('collection');
      if (!encoded) return false;
      data = JSON.parse(encoded);
    }
  } catch { return false; }
  if (typeof data?.name !== 'string' || !data.name.trim() || data.name.length > 60 ||
      !Array.isArray(data.tools) || data.tools.length > 120) return false;
  const ids = new Set(data.tools.filter(id => typeof id === 'string' && id.length <= 80));
  const shared = tools.filter(tool => ids.has(tool.id));
  const list = el('ul');
  for (const tool of shared) {
    const item = el('li');
    item.append(button(tool.name, () => details(tool)));
    list.append(item);
  }
  show(el('h2', data.name), el('p', shared.length
    ? t('مجموعة أدوات مشتركة', 'Shared tool collection')
    : t('الأدوات في هذه المجموعة غير متاحة في الدليل الحالي.', 'These tools are unavailable in the current directory.')), list);
  return true;
}

function openCollections(){
  const name=el('input');
  name.placeholder=t('اسم المجموعة','Collection name');
  name.setAttribute('aria-label',name.placeholder);
  name.maxLength=60;
  const status=el('p');
  status.setAttribute('role','status');
  const panel=el('div');
  panel.className='profile-grid';
  let groups=personalList('atlas-collections').filter(group => typeof group?.name === 'string' && Array.isArray(group.tools));
  function update(){
    panel.replaceChildren();
    for(const group of groups){
      const card=el('section');
      card.className='profile-section';
      card.append(el('h3',group.name));
      const picker=el('select');
      picker.setAttribute('aria-label',t('أداة لإضافتها','Tool to add')+' · '+group.name);
      for(const tool of tools)picker.add(new Option(tool.name,tool.id));
      const list=el('ul');
      for(const id of group.tools){
        const tool=tools.find(x=>x.id===id);
        if(!tool)continue;
        const item=el('li');
        const remove=button(t('إزالة','Remove'),()=>{
          group.tools=group.tools.filter(value=>value!==id);
          save();
        });
        remove.setAttribute('aria-label',t('إزالة','Remove')+' '+tool.name);
        item.append(button(tool.name,()=>details(tool)),remove);
        list.append(item);
      }
      const add=button(t('أضف الأداة','Add tool'),()=>{
        if(picker.value&&!group.tools.includes(picker.value)){
          group.tools.push(picker.value);
          save();
        }
      });
      const share = button(t('إنشاء رابط مشاركة', 'Create share link'), () => {
        const address = new URL('./', location.href);
        const ids = group.tools.filter(id => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id));
        address.hash = 'list=' + encodeURIComponent(group.name) + '/' + ids.join(',');
        if (address.hash.length > 4096) {
          status.textContent = t('المجموعة كبيرة جدًا للمشاركة برابط.', 'This collection is too large to share by URL.');
          return;
        }
        const field = el('input');
        field.readOnly = true;
        field.value = address.href;
        field.setAttribute('aria-label', t('رابط المجموعة', 'Collection link'));
        share.replaceWith(field);
        field.focus();
        field.select();
      });
      share.disabled = !group.tools.length;
      card.append(picker,add,list,share);
      panel.append(card);
    }
  }
  function save(){
    preferences.set('atlas-collections',JSON.stringify(groups));
    update();
  }
  const create=button(t('إنشاء مجموعة','Create collection'),()=>{
    const value=name.value.trim();
    if(!value||groups.some(group=>group.name===value)){
      status.textContent=t('أدخل اسمًا مختلفًا.','Enter a different name.');
      return;
    }
    groups.push({name:value,tools:[]});
    name.value='';
    save();
    status.textContent=t('أُنشئت المجموعة.','Collection created.');
  });
  update();
  show(el('h2',t('مجموعاتي','My collections')),el('p',t('تُحفظ على هذا المتصفح.','Saved in this browser.')),name,create,status,panel);
}
async function openAcademy() {
  const panel = el('div');
  panel.append(el('p', t('جارٍ تحميل الدروس…', 'Loading courses…')));
  show(el('h2',t('أكاديمية أطلس','Atlas Academy')), panel);
  try {
    const { courses } = await loadLearningModule();
    if (!panel.isConnected || !$('modal').open) return;
    panel.replaceChildren(atlasLab.lessons(courses),
      button(t('تدرّب بقالب جاهز','Practice with a prompt'),openPromptLibrary));
  } catch {
    panel.replaceChildren(el('p', t('تعذّر تحميل الدروس.', 'The courses could not load.')), button(t('جرّب مجددًا', 'Retry'),openAcademy));
  }
}
const collectionsNav=$('atlas-collections');
const academyNav=$('atlas-academy');
if(collectionsNav)collectionsNav.onclick=openCollections;
if(academyNav)academyNav.onclick=openAcademy;

function labels(){if(collectionsNav)collectionsNav.textContent=t('مجموعاتي','Collections');if(academyNav)academyNav.textContent=t('الأكاديمية','Academy');if(workflowNav)workflowNav.textContent=t('مسارات العمل','Workflows');if(promptNav)promptNav.textContent=t('مكتبة الأوامر','Prompt library');renderTaskPicker();document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';$('lang').textContent=ar?'EN':'عربي';$('headline').textContent=t('اكتشف عالم الذكاء الاصطناعي','Explore the world of AI');$('intro').textContent=t('ابحث وقارن واختر الأداة المناسبة لمهمتك','Discover, compare and choose tools for your task');$('search').placeholder=t('ابحث عن أداة أو مجال','Search tools or categories');$('fav').textContent=t('المفضلة','Favorites')+(onlyFav?' ✓':'');$('account').textContent=user?t('الحساب','Account'):t('تسجيل الدخول','Sign in');$('recommend').textContent=t('رشح لي أداة','Find a tool');$('disclaimer').textContent=t('دليل مستقل. المعلومات والأسعار تحتاج مراجعة دورية.','Independent directory. Features and pricing require periodic verification.');let old=$('category').value;$('category').replaceChildren(new Option(t('جميع المجالات','All categories'),''));for(let x of new Map(tools.map(x=>[x.category,x])).values())$('category').add(new Option(cat(x),x.category));$('category').value=old;atlasFilters.labelFields();render();atlasExperience.home()}
$('search').oninput=render;$('category').onchange=render;$('lang').onclick=()=>{ar=!ar;preferences.set('lang', ar ? 'ar' : 'en');labels()};$('theme').onclick=()=>{document.body.classList.toggle('light');preferences.set('atlasTheme', document.body.classList.contains('light') ? 'light' : 'dark')};if(preferences.get('atlasTheme')==='light')document.body.classList.add('light');$('fav').onclick=()=>{onlyFav=!onlyFav;labels()};
function comparisonTools() {
  return [...chosen].map(id => tools.find(tool => tool.id === id)).filter(Boolean);
}

function openComparison() {
  const selected = comparisonTools();
  if (selected.length < 2) {
    show(el('p', t('اختر أداتين على الأقل باستخدام +', 'Select at least two tools using +')));
    return;
  }
  const unknown = t('بانتظار التحقق', 'Awaiting verification');
  const rows = [
    [t('المجال', 'Category'), ...selected.map(cat)],
    [t('الاستخدام الأساسي', 'Primary use'), ...selected.map(focus)],
    [t('دعم العربية', 'Arabic support'), ...selected.map(tool => {
      const language = atlasFilters.get(tool)?.language;
      return language ? t(...language) : unknown;
    })],
    [t('المنصات الموثقة', 'Documented platforms'), ...selected.map(tool => atlasFilters.platformNames(tool) || unknown)],
    [t('رخصة الكود', 'Code license'), ...selected.map(tool => tool.verification?.code_license || unknown)],
    [t('مراجعة مصدر الأداة', 'Project source reviewed'), ...selected.map(tool => tool.verification?.checked || unknown)],
    [t('الخطط والأسعار', 'Plans and pricing'), ...selected.map(priceSummary)],
    [t('القيود الموثقة', 'Verified limits'), ...selected.map(tool => {
      const price = verifiedPrice(tool);
      return price?.[5] ? t(price[5], price[6]) : unknown;
    })],
    [t('خطوة أولى للتجربة', 'First trial step'), ...selected.map(tool => (ar ? workflows : enSteps)[tool.category]?.[0] || unknown)],
    [t('آخر تحقق من السعر', 'Pricing last checked'), ...selected.map(tool => verifiedPrice(tool)?.[4] || unknown)]
  ];
  const table = el('table');
  const head = table.createTHead().insertRow();
  for (const title of [t('الأداة', 'Tool'), ...selected.map(tool => tool.name)]) {
    const cell = el('th', title);
    cell.scope = 'col';
    head.append(cell);
  }
  const body = table.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const cell = el('th', label);
    cell.scope = 'row';
    row.append(cell, ...values.map(value => el('td', value)));
    if (values.every(value => value === values[0])) row.dataset.identical = 'true';
  }
  const sources = body.insertRow();
  const label = el('th', t('المصادر', 'Sources'));
  label.scope = 'row';
  sources.append(label);
  for (const tool of selected) {
    const cell = sources.insertCell();
    const price = verifiedPrice(tool);
    const official = link(tool);
    if (price) {
      official.href = price[1];
      official.textContent = t('السعر الرسمي', 'Official pricing');
    }
    cell.append(official);
    const facts = atlasFilters.get(tool);
    for (const [name, url] of [
      [t('توثيق الدعم', 'Support documentation'), facts?.source],
      [t('دعم الهاتف', 'Mobile availability'), facts?.mobile],
      [t('مصدر المشروع', 'Project source'), tool.verification?.source]
    ]) {
      if (!url || url === official.href) continue;
      const source = el('a', name);
      source.href = url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      cell.append(document.createTextNode(' · '), source);
    }
  }

  const frame = el('div');
  frame.className = 'comparison-scroll';
  frame.tabIndex = 0;
  frame.setAttribute('role', 'region');
  frame.setAttribute('aria-label', t('جدول المقارنة', 'Comparison table'));
  frame.append(table);
  const differences = button(t('اعرض الفروق فقط', 'Show differences only'), () => {
    const enabled = differences.getAttribute('aria-pressed') !== 'true';
    differences.setAttribute('aria-pressed', String(enabled));
    for (const row of body.querySelectorAll('[data-identical]')) row.hidden = enabled;
  });
  differences.setAttribute('aria-pressed', 'false');
  const address = new URL('./', location.href);
  address.search = 'c=' + selected.map(tool => encodeURIComponent(tool.id)).join(',') + '&lang=' + (ar ? 'ar' : 'en');
  const share = el('input');
  share.type = 'url';
  share.readOnly = true;
  share.value = address.href;
  share.setAttribute('aria-label', t('رابط المقارنة', 'Comparison link'));
  const status = el('p');
  status.setAttribute('role', 'status');
  const copy = button(t('نسخ رابط المقارنة', 'Copy comparison link'), async () => {
    try {
      await navigator.clipboard.writeText(share.value);
      status.textContent = t('تم النسخ.', 'Link copied.');
    } catch {
      share.focus();
      share.select();
    }
  });
  const exportButton = button(t('تصدير المقارنة', 'Export comparison'), () => {
    const artifact = new Blob([JSON.stringify({
      tools: selected.map(tool => ({
        id:tool.id, name:tool.name, url:tool.url,
        sources:[...new Set([tool.verification?.source, verifiedPrice(tool)?.[1],
          atlasFilters.get(tool)?.source, atlasFilters.get(tool)?.mobile].filter(Boolean))]
      })),
      rows
    }, null, 2)], { type: 'application/json' });
    const objectUrl = URL.createObjectURL(artifact);
    const download = el('a');
    download.href = objectUrl;
    download.download = 'atlas-comparison.json';
    download.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  });
  show(el('h2', t('المقارنة', 'Comparison')), differences, frame, share, copy, exportButton, status);
}

$('compare').onclick = openComparison;
let rankAdvisor;

$('recommend').onclick = () => {
  const panel = el('div');
  panel.className = 'tool-detail';
  const form = el('form');
  form.style.cssText = 'display:grid;gap:10px';
  const query = el('input');
  query.type = 'search';
  query.maxLength = 200;
  query.placeholder = t('مثال: تلخيص مستند أو تصميم عرض','Example: summarize a document');
  query.setAttribute('aria-label', t('المهمة التي تريد إنجازها','Task you want to complete'));
  const category = $('category').cloneNode(true);
  category.removeAttribute('id');
  category.value = '';
  const free = el('input');
  free.type = 'checkbox';
  const budget = el('label');
  budget.append(free, document.createTextNode(t(' خطة مجانية موثقة فقط',' Verified free plans only')));
  const submit = el('button', t('اعرض الترشيحات','Find matches'));
  submit.type = 'submit';
  submit.className = 'primary';
  const result = el('div');
  result.setAttribute('aria-live','polite');
  const cap = el('input');
  cap.type = 'number';
  cap.min = '0';
  cap.max = '100000';
  cap.step = '0.01';
  const capLabel = el('label', t('الحد الشهري لكل أداة بالدولار (اختياري)', 'Monthly USD limit per tool (optional)'));
  capLabel.append(cap);
  const level = el('select');
  level.setAttribute('aria-label', t('مستوى الخبرة', 'Experience level'));
  level.add(new Option(t('مبتدئ', 'Beginner'), 'beginner'));
  level.add(new Option(t('لدي خبرة', 'Experienced'), 'experienced'));
  form.append(query,category,budget,capLabel,level,submit);
  const loading = el('p', t('جارٍ إعداد الترشيحات…', 'Preparing recommendations…'));
  loading.className = 'atlas-advisor-busy';
  loading.setAttribute('role', 'status');
  form.onsubmit = event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    result.setAttribute('aria-busy', 'true');
    form.after(loading);
    const term = query.value.trim();
    const calculate = (refine = false) => {
      try {
        if (!panel.isConnected || !$('modal').open || term !== query.value.trim()) return;
        const requirements = directoryRequirements(term, { free: free.checked, cap: cap.value === '' ? undefined : cap.valueAsNumber });
        const freeOnly = requirements.free;
        const maximum = requirements.cap;
        const accepts = tool => !needsEvidence(requirements) ||
          atlasIntelligence.fits(directoryGraph().nodes.get(tool.id), requirements);
        const results = rankAdvisor(term, category.value, freeOnly, accepts);
        if (!refine) enhanceRanking(term, () => calculate(true));
        result.replaceChildren();
        const plan = atlasExperience.plan(term, category.value, freeOnly, results, accepts);
        if (plan) result.append(atlasExperience.renderPlan(plan));
        if(!results.length){
          result.append(el('p',t('لم نجد مطابقة. جرّب وصفًا أقصر أو اختر مجالًا أوسع.','No matches. Try a shorter task or a broader category.')));
          return;
        }
        for(const row of results){
          const group = el('section');
          group.className = 'profile-section';
          group.append(toolTitle('h3',row.tool),el('p',focus(row.tool)),el('p',priceSummary(row.tool)));
          const price = verifiedPrice(row.tool);
          if (price?.[5]) group.append(el('p', t(price[5], price[6])));
          group.append(el('p', t('المجال المطابق', 'Matched category') + ' · ' + cat(row.tool)));
          const trial = (ar ? workflows : enSteps)[row.tool.category]?.[0];
          const trialLabel = level.value === 'beginner'
            ? t('خطوة أولى', 'First step')
            : t('اختبار ملاءمة الأداة لعملك', 'Validate fit for your workflow');
          if (level.value === 'beginner' && trial) group.append(el('p', trialLabel + ' · ' + trial));
          if (level.value === 'experienced') group.append(el('p', trialLabel + ' · ' + t(
            'جرّب الملف نفسه في أداتين وقارن الإخراج والقيود قبل الاشتراك.',
            'Use the same sample in two tools and compare exports and limits before subscribing.')));
          if(row.matches.length)group.append(el('p',t('كلمات مطابقة','Matched keywords')+' · '+row.matches.join('، ')));
          const evidence = directoryGraph().nodes.get(row.tool.id)?.evidence;
          const checks = [
            [t('المهمة', 'Task'), row.matches.length || semanticValue(row.tool, term) > .82 ? true : null],
            [t('المجال', 'Category'), category.value ? row.tool.category === category.value : null],
            [t('الميزانية', 'Budget'), maximum !== Infinity || freeOnly ? (price ? (freeOnly ? price[3] === true :
              atlasIntelligence.fits({ price }, { cap: maximum })) : null) : null],
            [t('المنصة', 'Platform'), requirements.platform ? Boolean(evidence?.platforms?.includes(requirements.platform)) : null],
            [t('العربية', 'Arabic'), requirements.arabic ? Boolean(evidence?.language) : null]
          ];
          const requested = checks.filter(([label, value], index) => index === 0 || value !== null);
          const confirmed = requested.filter(([, value]) => value === true).length;
          group.append(el('small', t('مؤشرات الملاءمة: ', 'Fit signals: ') + confirmed + '/' + requested.length +
            ' · ' + requested.map(([label, value]) => label + ': ' +
              (value === null ? t('غير محسوم', 'undetermined') : value ? t('مطابق', 'matches') : t('غير مطابق', 'mismatch'))).join(' · ')));
          if (evidence?.language && requirements.arabic) group.append(el('small', t(...evidence.language)));
          group.append(button(t('التفاصيل والبدائل','Details and alternatives'),()=>details(row.tool)),link(row.tool));
          result.append(group);
        }
      } finally {
        loading.remove();
        result.removeAttribute('aria-busy');
        submit.disabled = false;
      }
    };
    // Run immediately in the next task so input feedback stays responsive.
    setTimeout(() => calculate(), 0);
  };
  panel.append(el('h2',t('مستشار أطلس','Atlas Advisor')),el('p',t('ترشيح محلي حسب وصف المهمة والمجال والخطط الموثقة.','Local matching by task description, category and verified plans.')),form,result);
  show(panel);
  query.focus();
};
let v6Features;
async function openV6(feature) {
  try {
    v6Features ??= import('./atlas-v6.js?v=11.8');
    await (await v6Features)[feature]();
  } catch {
    v6Features = null;
    show(el('p', t('تعذّر فتح الميزة. حاول مرة أخرى.', 'Could not open this feature. Try again.')));
  }
}
for (const feature of ['mission', 'universe', 'command', 'promptStudio', 'agent', 'localLab']) {
  $('atlas-v6-' + feature).onclick = () => openV6(feature);
}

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
        preferences.set('atlasRecovery', '0');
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

$('account').onclick = async () => {
  await cloudDirectoryReady;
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
  const studio = el('a', t('استوديو أطلس', 'Atlas Studio'));
  studio.href = './studio-v3.html';
  const saved = button(t('المفضلة', 'Favorites'), () => {
    if (!onlyFav) $('fav').click();
    $('modal').close();
    $('directory').scrollIntoView();
  });
  show(el('h2', t('الحساب', 'Account')), el('p', user.email || t('تم تسجيل الدخول', 'Signed in')),
    button(t('مجموعاتي', 'My collections'), openCollections), saved, studio, signOut, message);
};
function showLoading() {
  if (tools.length) return;
  const grid = $('grid');
  const status = el('p', t('جارٍ تحميل الدليل…', 'Loading directory…'));
  status.className = 'atlas-skeleton-status';
  status.setAttribute('role', 'status');
  grid.replaceChildren(status);
  grid.setAttribute('aria-busy', 'true');
  for (let i = 0; i < 3; i++) {
    const card = el('div');
    card.className = 'card atlas-skeleton';
    card.setAttribute('aria-hidden', 'true');
    grid.append(card);
  }
}
let localTools = [];
let remoteToolIds = new Set();
let catalogRequest = 0;

async function load() {
  const request = ++catalogRequest;
  const skeletonTimer = !tools.length ? setTimeout(showLoading, 150) : null;
  if (!localTools.length) {
    try {
      [localTools] = await Promise.all([
        fetch('tools.json').then(response => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        }),
        loadPreviewManifest()
      ]);
      clearTimeout(skeletonTimer);
      // Yield a paint to the hero before constructing the first directory grid.
      if (matchMedia('(max-width: 760px)').matches && !document.hidden) {
        await new Promise(resolve => {
          const timeout = setTimeout(resolve, 160);
          requestAnimationFrame(() => requestAnimationFrame(() => {
            clearTimeout(timeout);
            resolve();
          }));
        });
      }
      snapshotIds = new Set(localTools.map(tool => tool.id));
      tools = localTools;
      labels();
    } catch {
      clearTimeout(skeletonTimer);
      $('grid').removeAttribute('aria-busy');
      $('grid').replaceChildren();
      $('status').textContent = t('تعذر تحميل الدليل المحلي.', 'Failed to load the local directory.');
    }
  }
  await cloudDirectoryReady;
  if (!db || request !== catalogRequest) return;
  try {
    const { data, error } = await db.from('tools').select('*').order('name').abortSignal(AbortSignal.timeout(5000));
    if (request !== catalogRequest) return;
    if (error) throw error;
    remoteToolIds = new Set(Array.isArray(data) ? data.map(row => row?.id) : []);
    tools = atlasIntelligence.mergeCatalog(localTools, data, tools);
    $('status').textContent = data?.length ? '' :
      t('عرض الدليل المحلي؛ قاعدة البيانات فارغة.', 'Showing local directory; database is empty.');
  } catch {
    if (request !== catalogRequest) return;
    remoteToolIds = new Set();
    tools = localTools;
    $('status').textContent = t('عرض الدليل المحلي؛ قاعدة البيانات غير متاحة.', 'Showing local directory; database unavailable.');
  }
  labels();
}
let sessionVersion = 0;
async function session(current) {
  const version = ++sessionVersion;
  const account = current?.user || null;
  const previous = user?.id;
  user = account;
  if (previous !== user?.id) {
    isAdmin = false;
    admin();
  }
  let granted = false;
  if (account && db) {
    try {
      const { data, error } = await db.from('admins').select('user_id').eq('user_id', account.id).maybeSingle();
      granted = !error && data?.user_id === account.id;
    } catch { /* Keep admin controls hidden if verification fails. */ }
  }
  if (version !== sessionVersion) return;
  isAdmin = granted;
  labels();
  admin();
}
function admin(){let a=$('admin');a.hidden=!isAdmin;a.replaceChildren();if(!isAdmin)return;let select=el('select');select.add(new Option(t('أداة جديدة','New tool'),''));tools.filter(x=>!x.verification||remoteToolIds.has(x.id)).forEach(x=>select.add(new Option(x.name,x.id)));let fields={};const fieldLabels={id:t('المعرّف','ID'),name:t('الاسم','Name'),url:'URL',category:t('المجال (إنجليزي)','Category (EN)'),category_ar:t('المجال (عربي)','Category (AR)'),focus:t('التخصص','Focus'),description_ar:t('الوصف (عربي)','Description (AR)'),pricing:t('التسعير','Pricing')};for(let k of ['id','name','url','category','category_ar','focus','description_ar','pricing']){fields[k]=el('input');fields[k].placeholder=fieldLabels[k];fields[k].setAttribute('aria-label',fieldLabels[k])}select.onchange=()=>{let x=tools.find(x=>x.id===select.value)||{};for(let k in fields)fields[k].value=x[k]||''};let msg=el('p');msg.setAttribute('role','status');function validate(x){if(!x.id||!x.name)return t('المعرّف والاسم مطلوبان.','ID and name are required.');if(!/^https:\/\//.test(x.url))return t('الرابط يجب أن يبدأ بـ https://','URL must start with https://');if(!workflows[x.category])return t('المجال غير معروف.','Unknown category.');return null}a.append(el('h2',t('لوحة الإدارة','Admin panel')),select,...Object.values(fields),button(t('حفظ','Save'),async()=>{let x=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));const err=validate(x);if(err){msg.dataset.state='error';msg.textContent=err;return}delete msg.dataset.state;msg.textContent=t('جارٍ الحفظ…','Saving…');try{const r=await db.from('tools').upsert(x);if(r.error){msg.dataset.state='error';msg.textContent=r.error.message}else{msg.textContent=t('تم الحفظ.','Saved.');await load()}}catch(e){msg.dataset.state='error';msg.textContent=e.message||t('خطأ غير متوقع.','Unexpected error.')}}),button(t('حذف','Delete'),async()=>{if(!select.value||!confirm(t('حذف هذه الأداة؟','Delete this tool?')))return;msg.textContent=t('جارٍ الحذف…','Deleting…');try{const r=await db.from('tools').delete().eq('id',select.value);if(r.error){msg.dataset.state='error';msg.textContent=r.error.message}else{msg.textContent=t('تم الحذف.','Deleted.');await load();admin()}}catch(e){msg.dataset.state='error';msg.textContent=e.message||t('خطأ غير متوقع.','Unexpected error.')}}),msg)}
function initSupabase() {
  const config = window.ATLAS_CONFIG;
  if (!config?.url || !config.anonKey) return Promise.resolve();
  return new Promise(resolve => {
    const script = el('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
    script.integrity = 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV';
    script.crossOrigin = 'anonymous';
    script.referrerPolicy = 'no-referrer';
    const timer = setTimeout(() => {
      script.remove();
      resolve();
    }, 8000);
    script.onerror = () => { clearTimeout(timer); resolve(); };
    script.onload = () => {
      clearTimeout(timer);
      try {
        db = window.supabase.createClient(config.url, config.anonKey);
        db.auth.onAuthStateChange((event, current) => {
          if (event === 'PASSWORD_RECOVERY') {
            recoveryPending = true;
            preferences.set('atlasRecovery', '1');
            accountForm('recovery');
          }
          if (event === 'SIGNED_OUT') {
            recoveryPending = false;
            preferences.set('atlasRecovery', '0');
          }
          setTimeout(() => session(current), 0);
        });
        db.auth.getSession().then(({ data }) => session(data.session)).catch(() => {});
      } catch { db = null; } finally { resolve(); }
    };
    document.head.append(script);
  });
}
const cloudDirectoryReady = initSupabase();
(async () => {
  try {
    const loadingCatalog = load();
    await cloudDirectoryReady;
    if (preferences.get('atlasRecovery') === '1' && !recoveryPending && db) {
      const { data } = await db.auth.getSession();
      if (data.session) {
        recoveryPending = true;
        accountForm('recovery');
      }
    }
    await loadingCatalog;
    if (recoveryPending) return;
    const sharedWorkflow = typeof flowBuilder === 'undefined' ? null : flowBuilder.fromLink();
    if (sharedWorkflow) {
      flowBuilder.open(sharedWorkflow);
      return;
    }
    if (openSharedCollection()) return;
    const params = new URLSearchParams(location.search);
    const requested = params.get('tool');
    const comparison = (params.get('c') ?? params.get('compare'))?.slice(0, 400);
    if (comparison) {
      const existing = new Set(tools.map(tool => tool.id));
      for (const id of comparison.split(',').slice(0, 4)) {
        if (existing.has(id)) chosen.add(id);
      }
      if (params.get('lang') === 'en' || params.get('lang') === 'ar') ar = params.get('lang') === 'ar';
      labels();
      if (chosen.size >= 2) openComparison();
    } else if (requested) {
      if (['en', 'ar'].includes(params.get('lang'))) {
        ar = params.get('lang') === 'ar';
        labels();
      }
      const selected = tools.find(tool => tool.id === requested);
      if (selected) details(selected);
    } else if (params.get('advisor') === '1') {
      if (params.get('lang') === 'en' || params.get('lang') === 'ar') ar = params.get('lang') === 'ar';
      labels();
      $('recommend').click();
    }
  } catch {
    $('status').textContent = t('تعذر تحميل الدليل.', 'Unable to load the directory.');
  }
})();

// AI ATLAS — SMART SEARCH V3

function directoryRequirements(query, options = {}) {
  const parsed = atlasIntelligence.constraints(query);
  return { ...parsed, cap: options.cap ?? parsed.cap, free: parsed.free || options.free === true || options.cap === 0 };
}

const needsEvidence = requirements => requirements.free || Number.isFinite(requirements.cap) ||
  Boolean(requirements.platform || requirements.arabic);
let semanticValue = () => undefined;
let enhanceRanking = () => {};


function atlasNormalizeV3(value) {
  return normalizeSearch(String(value || ''))
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Search only accepts a single substitution, insertion or deletion.
function withinOneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edited = false;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (edited) return false;
    edited = true;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return true;
}

let atlasScoreV3;

// AI ATLAS — SMART SEARCH V4

(() => {
  const normalize = atlasNormalizeV3;

  const intents = {
    Video: 'فيديو|فديو|مونتاج|منتاج|مقاطع|مقطع|فلم|ريلز|تحريك|video|editing video|reels|animate|video clip|تحريك صوره',
    Images: 'صور|صوره|رسم|خلفيات|بوست|تصوير|image|photo|picture|illustration',
    Code: 'برمجه|اكواد|كود|موقع|تطبيق|تطوير|website|coding|programming|html|javascript|typescript|جافاسكربت|جافاسكريبت|debug|autocomplete',
    Design: 'تصميم|شعار|لوجو|بوستر|عرض تقديمي|بوربوينت|سلايدات|شرائح|design|logo|presentation|slides|سلايد|برزنتيشن',
    Audio: 'صوت|اصوات|تعليق صوتي|بودكاست|موسيقى|audio|voice|music|podcast|speech|narration|تسجيل صوتي',
    Writing: 'كتابه|مقال|رساله|اعاده صياغه|تدقيق|writing|essay|grammar|proofread|rewrite|تدقيق لغوي',
    Learning: 'دراسه|مذاكره|اختبار|واجب|شرح درس|رياضيات|study|learning|homework|exam|translation|ترجمه|اذاكر|اراجع الدرس|مفردات|بطاقات مراجعه|flashcard|vocabulary|quizzes',
    Research: 'بحث علمي|ابحاث|مصادر|دراسات|مراجع|research|papers|sources',
    Data: 'بيانات|جداول|اكسل|احصاء|excel|spreadsheet|analytics|جدول|رسم بياني|csv|chart|dashboard',
    Productivity: 'تنظيم|مهام|اداره مشاريع|اتمته|productivity|automation|tasks',
    Chat: 'محادثه|دردشه|اسئله|مساعد شخصي|سوالف|شات|chat|assistant|chatbot|تلخيص|لخص|summariz|summaris'
  };

  const groups = Object.entries(intents).map(
    ([category, terms]) => [
      category,
      terms.split('|').map(normalize)
    ]
  );

  const ignored = new Set(normalize(
    'اريد ابي ابغى باغي بغيت اريدك اسوي اعمل ودي ابغي ابا موه ابيك ' +
    'ارغب ممكن كيف افضل احسن شي شيء اداه برنامج ' +
    'موقع يساعدني احترافي احترافيه قوي جدا ' +
    'في من على عن الى لي ما بدون مجانا مجاني ' +
    'ادفع فلوس دفع يكون تكون انا عندي ' +
    'i want need a an the for to me my best ' +
    'free without paying make create tool and with this from into in on of for about its by that'
  ).split(' '));

  let previousQuery;
  let previousIntent;
  const searchDocuments = new WeakMap();

  function analyze(query) {
    if (query === previousQuery) return previousIntent;
    const text = normalize(query);

    const words = text.split(' ').filter(
      word => word && !ignored.has(word)
    );

    const categories = groups.filter(
      ([category, terms]) =>
        terms.some(term => text.includes(term))
    ).map(([category]) => category);

    const requirements = directoryRequirements(query);
    // Avoid treating a request for a data chart as an illustration.
    if (text.includes('رسم بياني') && categories.includes('Images')) {
      categories.splice(categories.indexOf('Images'), 1);
    }

    previousQuery = query;
    previousIntent = { text, words, categories, requirements };
    return previousIntent;
  }

  function searchDocument(tool) {
    const saved = searchDocuments.get(tool);
    if (saved) return saved;
    const info = normalize([
      tool.name,
      tool.focus,
      tool.focus_ar || toolFocus.get(tool.focus),
      tool.description_en,
      tool.category,
      tool.category_ar,
      tool.description_ar,
      ...(featuredTools[tool.id] || []),
      ...taskTags(tool).flatMap(
        row => row.slice(0, 2)
      )
    ].join(' '));

    const document = { name: normalize(tool.name), info, tokens: [...new Set(info.split(' '))] };
    searchDocuments.set(tool, document);
    return document;
  }

  function score(tool, query) {
    const intent = analyze(query);
    const { name, info, tokens } = searchDocument(tool);
    const matches = [];

    let points = 0;
    const price = verifiedPrice(tool);

    if (needsEvidence(intent.requirements) && !atlasIntelligence.fits(directoryGraph().nodes.get(tool.id), intent.requirements))
      return { tool, score: 0, matches };
    if (intent.text === name) points += 100;
    if (intent.categories.includes('Video') && intent.categories.includes('Images')) {
      if (tool.category === 'Video') points += 40;
      if (/image.to.video|تحريك الصور/.test(info)) points += 25;
    }

    if (tool.category === 'Audio' && /تعليق صوتي|voiceover|voice over|narration/.test(intent.text)) points += 12;
    if (intent.categories.includes(tool.category)) {
      points += 35;
    }

    for (const word of intent.words) {
      if (name.includes(word)) {
        points += 25;
        matches.push(word);
      } else if (info.includes(word)) {
        points += 12;
        matches.push(word);
      } else if (
        word.length >= 4 &&
        tokens.some(token => withinOneEdit(token, word))
      ) {
        points += 5;
        matches.push(word);
      }
    }

    if (intent.requirements.free && points > 0) points += 20;

    if (!intent.words.length &&
        !intent.categories.length) {
      points = intent.requirements.free
        ? (price?.[3] === true ? 20 : 0)
        : 1;
    }

    return { tool, score: atlasIntelligence.signal(points, semanticValue(tool, query)), matches };
  }

  atlasScoreV3 = function(tool, query) {
    return score(tool, query).score;
  };

  rankAdvisor = function(query, category, freeOnly, accepts = () => true) {
    return tools
      .filter(tool =>
        (!category || tool.category === category) &&
        (!freeOnly || verifiedPrice(tool)?.[3]) && accepts(tool)
      )
      .map(tool => score(tool, query))
      .filter(row => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  };

  $('search').oninput = render;

  console.log('Atlas Smart Search V4 loaded');
})();
