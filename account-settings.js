'use strict';
window.AtlasAccountSettings = (() => {
  function closure() {
    const original=user;if(!original || isAdmin || !db)return;
    const form=el('form');form.className='atlas-form';
    const pass=el('input');pass.type='password';pass.autocomplete='current-password';pass.required=true;
    const label=el('label',t('كلمة المرور الحالية','Current password'));label.className='atlas-field';label.append(pass);
    const check=el('input');check.type='checkbox';check.required=true;
    const consent=el('label');consent.className='atlas-check';consent.append(check,document.createTextNode(t('أفهم أن حذف حسابي ومساهماتي نهائي.','I understand that deletion of my account and contributions is permanent.')));
    const submit=el('button',t('حذف حسابي نهائيًا','Permanently delete my account'));submit.type='submit';
    const status=el('p');status.setAttribute('role','status');
    form.append(label,consent,submit,status);
    form.onsubmit=async e=>{
      e.preventDefault();if(!check.checked||user?.id!==original.id||submit.disabled)return;
      submit.disabled=true;
      try{
        const verified=await db.auth.signInWithPassword({email:original.email,password:pass.value}); pass.value='';
        if(verified.error || verified.data.user?.id!==original.id)throw Error('password');
        const closed=await db.rpc('atlas_close_own_account');if(closed.error)throw closed.error;
        AtlasState.eraseLocal(original.id);
        await db.auth.signOut({scope:'local'});await session(null);
        show(el('h2',t('حُذف حسابك','Account deleted')));
      }catch(e){status.textContent=e.message==='password'?t('تعذر التحقق من كلمة المرور.','Could not verify your password.'):t('تعذر إغلاق الحساب. يمكنك إعادة المحاولة أو التواصل مع الدعم.','The account could not be closed. Retry or contact support.');}
      finally{submit.disabled=false;}
    };
    show(el('h2',t('إغلاق حسابي','Close my account')),el('p',t('يمكنك تصدير بياناتك من لوحتي قبل المتابعة. يشمل الحذف المفضلة والمجموعات والتقييمات المرتبطة بحسابك.','Export your data from your dashboard before continuing. Deletion includes your account’s favorites, collections and reviews.')),form);
  }
  return {closure};
})();
