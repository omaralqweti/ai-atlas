'use strict';
const $=id=>document.getElementById(id), el=(tag,txt)=>{let x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x};
let ar=localStorage.lang!=='en', tools=[], chosen=new Set(), favorites=new Set(JSON.parse(localStorage.atlasFavorites||'[]')), onlyFav=false, db=null,user=null,isAdmin=false;
const t=(a,b)=>ar?a:b, cat=x=>ar?x.category_ar:x.category;
const workflows={Chat:['حدد السؤال والسياق','اطلب إجابة أو مثالاً','راجع الحقائق والمصادر'],Research:['حدد سؤال البحث','ابحث عن الدراسات والكلمات المفتاحية','راجع المصادر الأصلية'],Images:['صف الصورة المطلوبة','اختر الإعدادات المتاحة وجرب','راجع النتيجة وحقوق الاستخدام'],Video:['جهز وصف المشهد أو ملفاً تملك حقوقه','جرب إعدادات الفيديو المتاحة','راجع المقطع قبل التصدير'],Code:['حدد المشكلة وبيئة العمل','اطلب اقتراحاً للكود','اختبر الكود وراجع الأمان'],Writing:['أدخل مسودة غير حساسة','حدد الجمهور والنبرة','راجع الصياغة بنفسك'],Audio:['جهز نصاً أو تسجيلاً مصرحاً به','اختر ميزة الصوت المناسبة','راجع الجودة والحقوق'],Design:['حدد الهدف والمقاس','أنشئ مسودة تصميم','راجع النصوص والتنسيق'],Productivity:['حدد المهمة','جرب الميزة على بيانات غير حساسة','راجع النتائج قبل اعتمادها'],Learning:['حدد المفهوم الذي تريد تعلمه','اطلب شرحاً وتمريناً','تحقق من فهمك بحل مستقل'],Data:['جهز بيانات غير حساسة','حدد سؤال التحليل','تحقق من الحسابات والنتائج']};
const enSteps={Chat:['Define your question and context','Request an answer or example','Verify facts and sources'],Research:['Define a research question','Search for papers and keywords','Check original sources'],Images:['Describe the desired image','Try available settings','Review output and usage rights'],Video:['Prepare a scene description or authorized asset','Try available video settings','Review before exporting'],Code:['Define the problem and environment','Request a code suggestion','Test and review security'],Writing:['Enter a non-sensitive draft','Specify audience and tone','Review the wording'],Audio:['Prepare authorized text or audio','Choose the relevant audio feature','Check quality and rights'],Design:['Define goal and dimensions','Create a design draft','Review layout and text'],Productivity:['Define the task','Try with non-sensitive data','Review before adopting'],Learning:['Choose a concept','Request an explanation and practice','Solve independently to check understanding'],Data:['Prepare non-sensitive data','Define an analysis question','Verify calculations and results']};
function button(label,fn){let b=el('button',label);b.onclick=fn;return b}function show(...nodes){$('content').replaceChildren(...nodes);if(!$('modal').open)$('modal').showModal()}$('close').onclick=()=>$('modal').close();
function link(x){let a=el('a',t('الموقع الرسمي ↗','Official website ↗'));try{let u=new URL(x.url);if(u.protocol==='https:')a.href=u.href}catch{}a.target='_blank';a.rel='noopener noreferrer';return a}
function details(x){let name=el('h2',x.name);name.translate=false;name.dir='auto';let ol=el('ol');for(let s of (ar?workflows:enSteps)[x.category]||[])ol.append(el('li',s));show(name,el('p',x.focus),el('p',t('خطوات مقترحة عامة للفئة، وليست توثيقاً مؤكداً لواجهة الأداة.','Suggested category workflow, not verified product UI documentation.')),ol,link(x))}
const normalizeSearch=value=>value.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').trim();
function render(){let q=normalizeSearch($('search').value),c=$('category').value;let list=tools.filter(x=>(!c||x.category===c)&&(!onlyFav||favorites.has(x.id))&&q.split(/\s+/).every(word=>normalizeSearch([x.name,x.focus,x.category,x.category_ar,x.description_ar].join(' ')).includes(word)));$('count').textContent=list.length+t(' أداة',' tools');$('compare').textContent=t('مقارنة','Compare')+' ('+chosen.size+')';$('grid').replaceChildren();if(!list.length)$('grid').append(el('p',onlyFav?t('لا توجد أدوات مفضلة تطابق البحث.','No favorites match your search.'):t('لم نجد أدوات مطابقة. جرّب كلمات أخرى أو غيّر المجال.','No matching tools. Try different words or change the category.')));for(let x of list){let card=el('article');card.className='card';let logo=el('span',x.name.slice(0,2).toUpperCase());logo.translate=false;logo.setAttribute('aria-hidden','true');logo.className='logo';let img=el('img');img.width=32;img.height=32;img.alt='';img.loading='lazy';img.onload=()=>logo.replaceChildren(img);try{img.src='https://'+new URL(x.url).hostname+'/favicon.ico'}catch{}let name=el('h3',x.name);name.translate=false;name.dir='auto';card.append(logo,name,el('p',cat(x)+' · '+x.focus),el('small',t('السعر: تحقق من الموقع','Pricing: check website')),el('hr'),link(x),el('br'),button(t('التفاصيل','Details'),()=>details(x)),button(favorites.has(x.id)?'★':'☆',()=>{favorites.has(x.id)?favorites.delete(x.id):favorites.add(x.id);localStorage.atlasFavorites=JSON.stringify([...favorites]);render()}),button(chosen.has(x.id)?'✓':'+',()=>{if(chosen.has(x.id))chosen.delete(x.id);else if(chosen.size<4)chosen.add(x.id);render()}));$('grid').append(card)}}
function labels(){document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';$('lang').textContent=ar?'EN':'عربي';$('headline').textContent=t('اكتشف عالم الذكاء الاصطناعي','Explore the world of AI');$('intro').textContent=t('ابحث وقارن واختر الأداة المناسبة لمهمتك','Discover, compare and choose tools for your task');$('search').placeholder=t('ابحث عن أداة أو مجال','Search tools or categories');$('fav').textContent=t('المفضلة','Favorites')+(onlyFav?' ✓':'');$('account').textContent=user?t('الحساب','Account'):t('تسجيل الدخول','Sign in');$('recommend').textContent=t('رشح لي أداة','Find a tool');$('disclaimer').textContent=t('دليل مستقل. المعلومات والأسعار تحتاج مراجعة دورية.','Independent directory. Features and pricing require periodic verification.');let old=$('category').value;$('category').replaceChildren(new Option(t('جميع المجالات','All categories'),''));for(let x of new Map(tools.map(x=>[x.category,x])).values())$('category').add(new Option(cat(x),x.category));$('category').value=old;render()}
$('search').oninput=render;$('category').onchange=render;$('lang').onclick=()=>{ar=!ar;localStorage.lang=ar?'ar':'en';labels()};$('theme').onclick=()=>{document.body.classList.toggle('light');localStorage.atlasTheme=document.body.classList.contains('light')?'light':'dark'};if(localStorage.atlasTheme==='light')document.body.classList.add('light');$('fav').onclick=()=>{onlyFav=!onlyFav;labels()};
$('compare').onclick=()=>{let xs=tools.filter(x=>chosen.has(x.id));if(xs.length<2)return show(el('p',t('اختر أداتين على الأقل باستخدام +','Select at least two tools using +')));let table=el('table');for(let row of [[t('الأداة','Tool'),...xs.map(x=>x.name)],[t('المجال','Category'),...xs.map(cat)],[t('التخصص','Focus'),...xs.map(x=>x.focus)],[t('السعر','Pricing'),...xs.map(()=>t('غير متحقق','Unverified'))]]){let tr=el('tr');row.forEach(v=>tr.append(el('td',v)));table.append(tr)}show(el('h2',t('المقارنة','Comparison')),table)};
$('recommend').onclick=()=>{let s=$('category').cloneNode(true),q=el('input');q.placeholder=t('كلمة مفتاحية بالإنجليزية','Optional keyword');let result=el('div');show(el('h2',t('حدد مجال احتياجك','Choose your task category')),s,q,button(t('عرض المرشحات','Find matches'),()=>{let a=tools.filter(x=>!s.value||x.category===s.value).map(x=>({x,score:q.value.trim()&&x.focus.toLowerCase().includes(q.value.toLowerCase().trim())?1:0})).sort((a,b)=>b.score-a.score).slice(0,5);result.replaceChildren(el('p',t('ترشيحات حسب تطابق المجال والكلمات، وليست ترتيب جودة مختبراً.','Matches by category and keyword, not tested quality rankings.')),...a.map(({x})=>button(x.name+' · '+x.focus,()=>details(x))))}),result)};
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

function accountForm(mode) {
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
  const email = el('input');
  email.type = 'email';
  email.autocomplete = 'email';
  email.required = true;
  email.placeholder = t('البريد الإلكتروني', 'Email address');
  email.setAttribute('aria-label', email.placeholder);

  const password = el('input');
  password.type = 'password';
  password.required = true;
  password.autocomplete = signup || recovery ? 'new-password' : 'current-password';
  password.placeholder = signup || recovery
    ? t('كلمة المرور (12 حرفًا على الأقل)', 'Password (at least 12 characters)')
    : t('كلمة المرور', 'Password');
  password.setAttribute('aria-label', password.placeholder);
  if (signup || recovery) password.minLength = 12;

  const message = el('p');
  message.setAttribute('role', 'status');
  const submit = el('button', reset ? t('إرسال رابط الاستعادة', 'Send reset link') : title);
  submit.type = 'submit';
  if (!recovery) form.append(email);
  if (!reset) form.append(password);
  form.append(submit, message);

  function switchTo(label, target) {
    const control = button(label, () => {
      const address = email.value;
      accountForm(target).value = address;
    });
    control.type = 'button';
    form.append(control);
  }
  if (mode === 'login') {
    switchTo(t('إنشاء حساب', 'Create account'), 'signup');
    switchTo(t('نسيت كلمة المرور؟', 'Forgot password?'), 'reset');
  } else if (!recovery) {
    switchTo(t('العودة إلى تسجيل الدخول', 'Back to sign in'), 'login');
  }

  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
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
        message.textContent = authMessage(result.error);
        return;
      }

      password.value = '';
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
      message.textContent = authMessage(error);
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  };
  show(el('h2', title), form);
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
