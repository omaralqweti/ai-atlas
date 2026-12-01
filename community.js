'use strict';
window.AtlasCommunity = (() => {
  const read = (key,fallback) => {try {return JSON.parse(preferences.get(key)) ?? fallback;} catch {return fallback;}};
  const write = (key,value) => preferences.set(key,JSON.stringify(value));
  const status = () => {const p=el('p');p.setAttribute('role','status');return p;};
  const heading = (...s) => el('h2', t(...s));
  const block = (...nodes) => {const s=el('section');s.className='profile-section';s.append(...nodes);return s;};
  const field = (label,input) => {const l=el('label',label);l.className='atlas-field';l.append(input);return l;};
  function check(label,checked,onChange) {
    const input=el('input');input.type='checkbox';input.checked=checked;
    input.onchange=()=>onChange(input.checked);
    const l=el('label');l.className='atlas-check';l.append(input,document.createTextNode(label));return l;
  }
  function external(url,title) {
    const a=el('a',title);
    try {const u=new URL(url);if(u.protocol==='https:'){a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';}} catch {}
    return a;
  }
  function errorText(e) {
    const m=e?.message || '';
    if(m.includes('hourly_limit')) return t('بلغت حد الطلبات لهذه الساعة. يمكنك المحاولة في الساعة التالية.','Hourly limit reached. Try again next hour.');
    if(e?.code==='23505') return t('لقد أرسلت هذا الطلب من قبل.','You have already submitted this request.');
    if(m.includes('confirmed_account_required')) return t('أكّد بريد الحساب أولًا.','Confirm your account email first.');
    if(m.includes('unknown_tool')) return t('التقييم غير متاح لهذه الأداة في دليل المجتمع حاليًا.','This tool is not yet available in the community database.');
    return t('تعذر الاتصال بخدمة المجتمع. احتفظ بنصك وحاول لاحقًا.','Community service unavailable. Keep your text and try again later.');
  }
  function signin() {return button(t('تسجيل الدخول','Sign in'),()=>$('account').click());}
  async function rpc(name,args) {
    if(!db || navigator.onLine===false) throw Error('offline');
    const {data,error}=await db.rpc(name,args);if(error)throw error;return data;
  }
  function submitForm(form, label, action) {
    const msg=status(), submit=el('button',label);submit.type='submit';submit.className='primary';
    form.append(submit,msg);
    form.onsubmit=async event=>{
      event.preventDefault();if(submit.disabled)return;
      submit.disabled=true;msg.textContent=t('جارٍ الحفظ…','Saving…');
      try {await action();msg.textContent=t('تم الإرسال للمراجعة.','Submitted for moderation.');}
      catch(e){msg.textContent=errorText(e);}
      finally{submit.disabled=false;}
    };
  }
  function request(kind,context='') {
    const titles={tool:['اقترح أداة','Suggest a tool'],report:['الإبلاغ عن مشكلة','Report an issue'],feature:['اقترح ميزة','Suggest a feature']};
    if(!Object.hasOwn(titles,kind))return;
    const title=heading(...titles[kind]);
    if(!user)return show(title,el('p',t('سجّل الدخول بحساب مؤكد لإرسال اقتراح أو بلاغ.','Sign in with a confirmed account to submit a suggestion or report.')),signin());
    const form=el('form');form.className='atlas-form';
    const subject=el('input');subject.required=true;subject.maxLength=120;subject.minLength=2;subject.value=context.slice(0,120);
    const url=el('input');url.type='url';url.maxLength=512;url.dir='ltr';url.placeholder='https://';url.pattern='https://.*';url.required=kind==='tool';
    const body=el('textarea');body.required=true;body.minLength=5;body.maxLength=1500;body.rows=5;
    form.append(field(t('العنوان','Title'),subject),field(kind==='tool'?t('رابط الأداة الرسمي','Official tool URL'):t('رابط اختياري','Optional link'),url),
      field(kind==='tool'?t('الاستخدامات والمميزات والأسعار ومصدرها','Uses, features, pricing and source'):t('التفاصيل','Details'),body));
    submitForm(form,t('إرسال للمراجعة','Submit for review'),async()=>{await rpc('atlas_request',{p_kind:kind,p_title:subject.value.trim(),p_url:url.value.trim(),p_body:body.value.trim()});form.reset();});
    show(title,form);
  }
  function rating(label,optional) {
    const s=el('select');s.required=!optional;s.add(new Option(optional?t('لم أختبرها','Not tested'):t('اختر تقييمًا','Select a rating'),''));
    for(let i=1;i<=5;i++)s.add(new Option(i+' / 5',String(i)));
    return [field(label,s),s];
  }
  async function reviews(tool) {
    const list=el('div'),note=status(),form=el('form');form.className='atlas-form';
    const title=heading('تقييمات الزوار','Community reviews');list.append(note);
    if(user) {
      const axes=[rating(t('التقييم العام','Overall')),rating(t('سهولة الاستخدام','Ease of use')),rating(t('القيمة مقابل السعر','Value for money')),rating(t('دعم العربية','Arabic support'),true)];
      const body=el('textarea');body.rows=4;body.required=true;body.minLength=10;body.maxLength=1200;
      form.append(el('h3',t('تجربتك مع الأداة','Your experience')),el('p',t('يُنشر تقييم واحد لكل حساب وأداة بعد المراجعة. تعديلك يحل محل تقييمك السابق.','One moderated review per account and tool. An edit replaces your existing review.')),...axes.map(x=>x[0]),field(t('ماذا جرّبت؟','What did you try?'),body));
      submitForm(form,t('إرسال التقييم','Submit review'),async()=>{const v=axes.map(a=>a[1].value?Number(a[1].value):null);await rpc('atlas_review_save',{p_tool:tool.id,p_stars:v[0],p_ease:v[1],p_value:v[2],p_arabic:v[3],p_body:body.value.trim()});form.reset();});
    } else form.append(el('p',t('سجّل الدخول لكتابة تقييم.','Sign in to write a review.')),signin());
    show(title,el('p',tool.name),list,form);note.textContent=t('جارٍ تحميل التقييمات…','Loading reviews…');
    try {
      const data=await rpc('atlas_reviews',{p_tool:tool.id});
      note.textContent=data.count ? data.average+' / 5 · '+data.count+' '+t('تقييمات معتمدة','approved reviews') : t('لا توجد تقييمات منشورة لهذه الأداة بعد.','No published reviews for this tool yet.');
      for(const row of data.latest||[]) list.append(block(el('h3',row.stars+' / 5'),el('p',row.body),el('small',String(row.updated_at).slice(0,10)+' · '+t('السهولة','Ease')+' '+row.ease+'/5 · '+t('القيمة','Value')+' '+row.value_score+'/5'+(row.arabic?' · '+t('العربية','Arabic')+' '+row.arabic+'/5':'')),button(t('إبلاغ','Report'),()=>request('report',tool.name+' #'+row.id))));
    } catch(e){note.textContent=errorText(e);}
  }
  const tracked=new Set();
  function metric(event) {
    if(!user||!db||preferences.get('atlasMetrics')!=='1'||tracked.has(user.id+event)||navigator.onLine===false)return;
    tracked.add(user.id+event);rpc('atlas_metric',{p_event:event}).catch(()=>{});
  }
  function activity(kind,text) {
    if(preferences.get('atlasHistoryOn')!=='1'||!text)return;
    const rows=read('atlasHistory',[]);if(!Array.isArray(rows))return;
    const value=String(text).slice(0,140);const previous=rows.filter(x=>x.kind!==kind||x.value!==value);
    write('atlasHistory',[{kind,value,at:new Date().toISOString()},...previous].slice(0,35));
  }
  function exportJSON(filename,obj) {
    const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
    const a=el('a');a.download=filename;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function share(value,label) {
    const note=status(),output=el('input');output.readOnly=true;output.value=value;output.dir='ltr';output.setAttribute('aria-label',label);
    const copy=button(t('نسخ الرابط','Copy link'),async()=>{
      try{await navigator.clipboard.writeText(output.value);note.textContent=t('تم نسخ الرابط.','Link copied.');}
      catch{output.focus();output.select();note.textContent=t('استخدم أمر النسخ على جهازك.','Use your device’s copy command.');}
    });show(heading('مشاركة','Share'),el('p',label),output,copy,note);
  }
  function shareGroup(group) {
    const url=new URL(location.pathname,location.origin);
    const ids=group.tools.filter(id=>tools.some(x=>x.id===id)).slice(0,50);
    url.hash=new URLSearchParams({collection:ids.join(','),name:group.name}).toString();
    share(url.href,t('من يحصل على الرابط يرى اسم المجموعة والأدوات الموجودة فيها عند مشاركتها.','Anyone with the link can see this snapshot of the collection name and tools.'));
  }
  function shared(params) {
    if(params.has('collection')){
      const ids=[...new Set(params.get('collection').split(',').slice(0,50))],name=params.get('name')?.slice(0,60)||t('مجموعة مشتركة','Shared collection');
      const members=ids.map(id=>tools.find(x=>x.id===id)).filter(Boolean);
      const save=button(t('حفظ نسخة خاصة','Save a private copy'),()=>{const groups=personalList('atlas-collections');let title=name, i=2;while(groups.some(v=>v.name===title)){title=name+' ('+i+')';i+=1;}groups.push({name:title,tools:members.map(x=>x.id)});write('atlas-collections',groups);openCollections();});
      show(el('h2',name),...members.map(x=>button(x.name,()=>details(x))),save);return true;
    }
    if(params.has('prompt')){const text=params.get('prompt').slice(0,2500);show(heading('أمر مشترك','Shared prompt'),el('p',text),button(t('حفظ الأمر','Save prompt'),()=>{savePrompt(t('أمر مشترك','Shared prompt'),text);dashboard();}));return true;}
    return false;
  }
  function savePrompt(name,text) {
    const rows=personalList('atlasPrompts').filter(x=>x.name!==name);
    rows.unshift({name:String(name).slice(0,100),text:String(text).slice(0,2500)});
    return write('atlasPrompts',rows.slice(0,15));
  }
  function sharePrompt(text){const url=new URL(location.pathname,location.origin);url.hash=new URLSearchParams({prompt:text.slice(0,2500)});share(url.href,t('النص المضمّن في الرابط مرئي لأي شخص يحصل عليه.','Anyone with the link can read the included prompt.'));}
  let radarData=null;
  async function fetchRadar() {
    if(!radarData)radarData=fetch('./radar.json').then(r=>{if(!r.ok)throw Error();return r.json();}).catch(e=>{radarData=null;throw e;});
    return radarData;
  }
  async function radar(inbox=false) {
    const listing=el('div');listing.className='atlas-stack';const note=status();
    const options=el('div'), enabled=preferences.get('atlasAlerts')!=='0';
    if(inbox)options.append(check(t('إظهار التنبيهات داخل أطلس','Show updates in Atlas'),enabled,v=>{preferences.set('atlasAlerts',v?'1':'0');radar(true);}));
    show(heading(...(inbox?['إشعاراتي','My notifications']:['رادار أطلس','Atlas Radar'])),options,listing,note);
    if(inbox&&!enabled)return;
    note.textContent=t('جارٍ التحميل…','Loading…');
    try {
      const data=await fetchRadar(),readIds=new Set(read('atlasRead',[]));
      const rows=Array.isArray(data.items)?data.items:[];
      const updates=Array.isArray(data.updates)?data.updates:[];
      const all=[...rows,...updates].sort((a,b)=>String(b.published).localeCompare(String(a.published)));
      for(const row of all.slice(0,48)){
        if(inbox&&readIds.has(row.id))continue;
        const meta=el('small',String(row.published||'').slice(0,10)+' · '+(row.kind?t('رصد أطلس','Atlas observation'):(data.feeds?.find(x=>x.id===row.source)?.name||row.source)));
        const s=block(meta,el('h3'));s.lastChild.append(external(row.url,Array.isArray(row.title)?t(...row.title):row.title));
        if(inbox)s.append(button(t('تحديد كمقروء','Mark as read'),()=>{readIds.add(row.id);write('atlasRead',[...readIds].slice(-150));radar(true);}));
        listing.append(s);
      }
      if(inbox && user) {
        try {const own=await rpc('atlas_my_contributions');for(const row of [...(own.reviews||[]),...(own.requests||[])].slice(0,20)){
          if(row.status==='pending')continue;const key='resolution-'+(row.tool||row.kind)+'-'+row.id+'-'+row.status+'-'+(row.updated_at||'');
          if(readIds.has(key))continue;
          listing.append(block(el('p',(row.tool||row.title)+' · '+(row.status==='approved'?t('قُبلت المساهمة','Contribution approved'):t('لم تُقبل المساهمة','Contribution declined'))),button(t('تحديد كمقروء','Mark as read'),()=>{readIds.add(key);write('atlasRead',[...readIds].slice(-150));radar(true);})));
        }}catch{note.textContent=t('تعذر جلب حالة مساهمات الحساب.','Could not load account contribution updates.');return;}
      }
      note.textContent=listing.children.length?'':t('لا توجد تحديثات جديدة لعرضها.','No new updates to show.');
    }catch{note.textContent=t('تعذر تحميل موجز الأخبار.','The news feed could not be loaded.');}
  }
  const slots={favorites:['المفضلة','Favorites'],collections:['المجموعات','Collections'],prompts:['الأوامر','Prompts'],comparisons:['المقارنات','Comparisons'],learning:['التعلم','Learning'],preferences:['التفضيلات','Preferences'],activity:['النشاط','Activity']};
  function syncPanel() {
    const section=block(el('h3',t('مزامنة الحساب','Account sync')));
    if(!user){section.append(el('p',t('مقتنيات الضيف محفوظة في هذا المتصفح. سجّل الدخول للمزامنة بين أجهزتك.','Guest items are saved in this browser. Sign in to sync across devices.')),signin());return section;}
    const summary=status(),actions=el('div');actions.className='atlas-actions';
    const messages={working:['تجري المزامنة…','Syncing…'],ready:['اكتملت المزامنة.','Up to date.'],offline:['المزامنة غير متاحة. تبقى التعديلات على هذا الجهاز حتى المحاولة التالية.','Sync unavailable. Edits stay on this device until the next attempt.'],full:['لم يُحفظ التغيير. بلغت مساحة التخزين المتاحة حدها.','Change could not be saved. Storage limit reached.'],pending:['تغييرات بانتظار المزامنة.','Changes queued.'],conflict:['تغيّرت البيانات على جهاز آخر. اختر النسخة المطلوبة لكل قسم.','Another device made changes. Choose a version for each section.']};
    const refresh=()=>{
      summary.textContent=t(...(messages[AtlasState.status()]||messages.pending));actions.replaceChildren();
      for(const slot of AtlasState.conflicts()){
        const row=el('div');row.append(el('strong',t(...slots[slot])),button(t('استخدم نسخة الحساب','Use cloud copy'),()=>AtlasState.resolve(slot,false)),button(t('احتفظ بنسخة هذا الجهاز','Keep this device version'),()=>AtlasState.resolve(slot,true)));actions.append(row);
      }
    };
    refresh();const onSync=()=>{if(!section.isConnected){window.removeEventListener('atlas:sync',onSync);return;}refresh();};window.addEventListener('atlas:sync',onSync);
    section.append(summary,actions,button(t('مزامنة الآن','Sync now'),()=>AtlasState.synchronize()));
    if(AtlasState.guestFavorites().some(id=>!favorites.has(id)))section.append(button(t('استيراد مفضلة الضيف من هذا الجهاز','Import guest favorites from this device'),()=>{for(const id of AtlasState.guestFavorites())favorites.add(id);write('atlasFavorites',[...favorites]);render();dashboard();}));
    return section;
  }
  function dashboard() {
    const grid=el('div');grid.className='profile-grid';const info=status();
    const fav=block(el('h3',t('أدواتي المفضلة','Favorite tools')));
    for(const x of tools.filter(x=>favorites.has(x.id)))fav.append(button(x.name,()=>details(x)));
    if(!fav.querySelector('button'))fav.append(el('p',t('اضغط النجمة على بطاقة أداة لحفظها.','Use the star on a tool card to save it.')));
    grid.append(syncPanel(),fav,block(button(t('مجموعاتي','Collections'),openCollections),button(t('الإشعارات','Notifications'),()=>radar(true)),button(t('تقدمي التعليمي','Learning progress'),()=>AtlasGuides.open('academy'))));
    const saves=block(el('h3',t('الأوامر والمقارنات المحفوظة','Saved prompts and comparisons')));
    for(const p of personalList('atlasPrompts')){if(p?.name&&p.text)saves.append(button(p.name,()=>show(el('h2',p.name),el('p',p.text),button(t('مشاركة','Share'),()=>sharePrompt(p.text)),button(t('إزالة','Remove'),()=>{write('atlasPrompts',personalList('atlasPrompts').filter(x=>x.name!==p.name));dashboard();}))));}
    for(const ids of personalList('atlasComparisons')){if(!Array.isArray(ids))continue;const xs=ids.map(id=>tools.find(x=>x.id===id)).filter(Boolean);if(xs.length>1)saves.append(button(xs.map(x=>x.name).join(' × '),()=>{chosen=new Set(xs.map(x=>x.id));render();AtlasDiscovery.compare();}));}
    if(saves.children.length===1)saves.append(el('p',t('احفظ أمرًا أو مقارنة لعرضها هنا.','Save a prompt or comparison to see it here.')));
    const history=block(el('h3',t('سجل النشاط','Activity history')),check(t('حفظ الزيارات وعبارات البحث','Remember visited tools and searches'),preferences.get('atlasHistoryOn')==='1',v=>preferences.set('atlasHistoryOn',v?'1':'0')));
    const entries=read('atlasHistory',[]);for(const row of (Array.isArray(entries)?entries:[])){const p=el('p',row.value);p.dir='auto';history.append(p);}
    if(entries.length)history.append(button(t('مسح سجل النشاط','Clear activity history'),()=>{write('atlasHistory',[]);dashboard();}));
    grid.append(saves,history);
    if(user) {
      const form=el('form');form.className='atlas-form';const name=el('input');name.maxLength=55;name.value=typeof user.user_metadata?.display_name==='string'?user.user_metadata.display_name:'';
      const avatar=el('select');for(const val of ['✦','☾','✧','☼','◈'])avatar.add(new Option(val,val));avatar.value=preferences.get('atlasAvatar')||'✦';
      const update=el('button',t('حفظ الملف الشخصي','Save profile'));update.type='submit';
      const message=status();
      form.append(field(t('اسم العرض','Display name'),name),field(t('صورة رمزية','Profile symbol'),avatar),update,message);
      form.onsubmit=async e=>{e.preventDefault();update.disabled=true;try{const {error}=await db.auth.updateUser({data:{display_name:name.value.trim()}});if(error)throw error;preferences.set('atlasAvatar',avatar.value);message.textContent=t('تم الحفظ.','Saved.');}catch{message.textContent=t('تعذر الحفظ.','Could not save.');}finally{update.disabled=false;}};
      grid.append(block(el('h3',user.email||t('حسابي','My account')),form,check(t('المساهمة بإحصاءات استخدام مجمعة','Contribute anonymous aggregate usage counts'),preferences.get('atlasMetrics')==='1',v=>{preferences.set('atlasMetrics',v?'1':'0');if(v)metric('visit');})));
    }
    const exp=button(t('تصدير بياناتي','Export my data'),async()=>{exp.disabled=true;try{const contributions=user?await rpc('atlas_my_contributions'):undefined;exportJSON('atlas-data.json',{version:1,saved:AtlasState.exported(),contributions,profile:user?{email:user.email,name:user.user_metadata?.display_name}:undefined});}catch(e){info.textContent=errorText(e);}finally{exp.disabled=false;}});
    show(heading('لوحتي الشخصية','My dashboard'),grid,exp,info);
  }
  async function moderation() {
    const list=el('div');list.className='atlas-stack';const msg=status();
    show(heading('إشراف أطلس','Atlas moderation'),list,msg);if(!isAdmin)return;
    msg.textContent=t('جارٍ التحميل…','Loading…');
    try {
      const data=await rpc('atlas_moderation');msg.textContent='';
      const mb=Math.round(data.db_bytes/1e6);
      list.append(block(el('h3',t('استخدام قاعدة البيانات','Database usage')),el('p',mb+' MB / 500 MB'),el('small',t('الحصة المنشورة للخطة المجانية. النقل والبريد يظهران في لوحة المزوّد.','Published Free database allowance. Transfer and email usage are shown by the providers.'))));
      const metrics=block(el('h3',t('إحصاءات اختيارية لآخر 30 يومًا','Opt-in counts over 30 days')));for(const [k,v] of Object.entries(data.metrics||{}))metrics.append(el('p',k+' · '+v));list.append(metrics);
      for(const kind of ['reviews','requests'])for(const row of data[kind]||[]){
        const item=block(el('h3',row.title||row.tool),el('p',row.body));
        if(row.url)item.append(external(row.url,row.url));
        for(const [value,a,b] of [['approved','قبول','Approve'],['rejected','رفض','Decline']])item.append(button(t(a,b),async()=>{try{await rpc('atlas_moderate',{p_kind:kind,p_id:row.id,p_status:value});item.remove();}catch(e){msg.textContent=errorText(e);}}));
        list.append(item);
      }
      try{
        const {checks}=await fetchRadar();
        if(checks?.checkedAt){
          const audit=block(el('h3',t('مراقبة المصادر','Source monitoring')),el('small',checks.checkedAt.slice(0,10)));
          for(const row of (checks.links||[]).filter(x=>!['reachable','ok'].includes(x.status)).slice(0,30))audit.append(el('p',row.tool+' · '+row.status));
          for(const row of (checks.prices||[]).filter(x=>x.status==='source-changed'))audit.append(el('p',row.tool+' · '+t('تغيّرت صفحة المزوّد وتحتاج إلى مراجعة السعر.','Provider page changed; check the actual price.')));
          list.append(audit);
        }
      }catch{}
      if(!data.reviews.length&&!data.requests.length)msg.textContent=t('لا توجد مساهمات في انتظار المراجعة.','The moderation queue is empty.');
    }catch(e){msg.textContent=errorText(e);}
  }
  return {dashboard,request,reviews,radar,moderation,shareGroup,shared,savePrompt,sharePrompt,activity,metric,exportJSON};
})();
