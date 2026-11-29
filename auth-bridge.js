'use strict';
window.AtlasAuth = (() => {
  // Only Atlas email links use this marker. Let the SDK handle its own OAuth and recovery callbacks.
  const callbackUrl = new URL(location.href);
  const mode = callbackUrl.searchParams.get('auth');
  const supported = mode === 'confirm' || mode === 'recover';
  const fragment = new URLSearchParams(callbackUrl.hash.slice(1));
  let tokenHash = '';
  let waiting = supported && !callbackUrl.searchParams.has('code') &&
    !fragment.has('access_token') && !fragment.has('error');
  if (supported && fragment.has('atlas-email-hash')) {
    const candidate = fragment.get('atlas-email-hash') || '';
    if (/^[a-z0-9_-]{20,256}$/i.test(candidate)) tokenHash = candidate;
    fragment.delete('atlas-email-hash');
    callbackUrl.hash = fragment.toString();
    history.replaceState(history.state, '', callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
  }

  function clearMode() {
    const url = new URL(location.href);
    if (!['confirm','recover'].includes(url.searchParams.get('auth'))) return;
    url.searchParams.delete('auth');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }
  function verifyForm(which, hash = '', hint = '') {
    const recovery = which === 'recover';
    if (which !== 'confirm' && !recovery) return;
    const panel = el('section');
    panel.className = 'auth-panel';
    const title = el('h2', recovery ? t('استعادة حساب أطلس','Recover your Atlas account') : t('تأكيد بريد أطلس','Confirm your Atlas email'));
    title.id = 'atlas-verification-heading';
    const intro = el('p', hash
      ? t('اضغط للمتابعة باستخدام الرابط الذي وصلك بالبريد.','Continue to verify the link you received by email.')
      : t('أدخل بريد الحساب والرمز من أحدث رسالة طلبتها. يمكنك إدخاله من أي جهاز.','Enter your account email and the code from your most recent request on any device.'));
    const form = el('form');
    form.className = 'auth-form';
    let email, code;
    if (!hash) {
      email = el('input');
      email.type = 'email'; email.required = true; email.autocomplete = 'email'; email.dir = 'ltr'; email.maxLength = 254;
      email.value = hint;
      code = el('input');
      code.type = 'text'; code.inputMode = 'numeric'; code.autocomplete = 'one-time-code'; code.dir = 'ltr';
      code.maxLength = 24; code.required = true;
      for (const [caption, input] of [[t('بريد الحساب','Account email'),email],[t('رمز الاستخدام الواحد','One-time code'),code]]) {
        const label = el('label', caption); label.className = 'auth-field'; label.append(input); form.append(label);
      }
    }
    const submit = el('button', recovery ? t('متابعة لتعيين كلمة مرور','Continue to set a password') : t('تأكيد البريد','Confirm email'));
    submit.type = 'submit'; submit.className = 'auth-submit';
    const status = el('p'); status.className = 'auth-message'; status.setAttribute('role','status');
    form.append(submit,status);
    if (hash) {
      const fallback = button(t('إدخال رمز الرسالة يدويًا','Enter the email code instead'), () => {
        tokenHash = ''; verifyForm(which);
      });
      fallback.type = 'button'; fallback.className = 'auth-secondary'; form.append(fallback);
    }
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      if (!db || navigator.onLine === false) {
        status.textContent = t('اتصل بالإنترنت ثم أعد المحاولة.','Connect to the internet and try again.'); return;
      }
      const type = recovery ? 'recovery' : 'email';
      let payload;
      if (hash) payload = {type, token_hash:hash};
      else {
        const token = code.value.replace(/[٠-٩]/g, n => String(n.charCodeAt(0)-0x660))
          .replace(/[۰-۹]/g, n => String(n.charCodeAt(0)-0x6f0)).replace(/\s+/g,'');
        if (!/^\d{6,10}$/.test(token)) {
          status.textContent = t('أدخل الأرقام كما وردت في الرسالة.','Enter the digits exactly as shown in the email.'); code.focus(); return;
        }
        payload = {type, email:email.value.trim(), token};
      }
      submit.disabled = true; form.setAttribute('aria-busy','true');
      status.textContent = t('جارٍ التحقق…','Verifying…');
      try {
        const {data, error} = await db.auth.verifyOtp(payload);
        if (error || !data?.session) {
          const limited = error?.status === 429;
          const unavailable = !error || error.status >= 500 || error.status === 0 || error.name === 'AuthRetryableFetchError';
          status.textContent = limited ? t('بلغت حد المحاولات. انتظر ثم أعد المحاولة.','Too many attempts. Wait before trying again.')
            : unavailable ? t('تعذر الوصول لخدمة التحقق. أعد المحاولة بعد قليل.','Verification is temporarily unavailable. Try again shortly.')
            : t('انتهت صلاحية الرمز أو تعذّر التحقق منه. استخدم أحدث رسالة وصلتك أو اطلب رسالة جديدة.','The link or code is invalid or expired. Use the latest email or request a new one.');
          return;
        }
        tokenHash = ''; hash = ''; if (code) code.value = '';
        clearMode();
        if (recovery) { recoveryPending = true; accountForm('recovery'); }
        else if (panel.isConnected && $('modal').open) {
          show(el('h2',t('تم تأكيد بريدك','Your email is confirmed')),el('p',t('مرحبًا بك في أطلس. يمكنك الآن استخدام حسابك.','Welcome to Atlas. Your account is ready to use.')));
        }
      } catch {
        status.textContent = t('تعذر الاتصال بخدمة التحقق. حاول مرة أخرى.','Unable to reach the verification service. Try again.');
      } finally {
        submit.disabled = false; form.removeAttribute('aria-busy');
      }
    };
    panel.append(title,intro,form); show(panel);
    $('modal').setAttribute('aria-labelledby', title.id);
    (email || submit).focus();
  }
  return {
    pending: () => waiting,
    open() { if (!waiting) return; waiting = false; verifyForm(mode,tokenHash); tokenHash = ''; },
    manual(which,hint='') { waiting = false; tokenHash = ''; verifyForm(which,'',hint); }
  };
})();
