'use strict';

(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const control = document.getElementById('atlas-motion-control');
  const active = () => !system.matches && root.dataset.motion !== 'off';
  const animations = new Set();

  function play(node, frames, duration) {
    if (!active() || !node?.animate) return;
    const animation = node.animate(frames, { duration, easing: 'cubic-bezier(.2,.7,.2,1)' });
    animations.add(animation);
    animation.onfinish = animation.oncancel = () => animations.delete(animation);
  }

  function label() {
    if (!control) return;
    const ar = root.lang === 'ar';
    const enabled = active();
    control.textContent = ar ? 'الحركة' : 'Motion';
    control.setAttribute('aria-label', ar ? 'الحركات البصرية' : 'Visual motion');
    control.setAttribute('aria-pressed', String(enabled));
    control.disabled = system.matches;
  }

  if (!control) return;
  label();
  control.addEventListener('click', () => {
    const preference = active() ? 'off' : 'on';
    root.dataset.motion = preference;
    try { localStorage.setItem('atlasMotion', preference); } catch {}
    if (!active()) for (const animation of animations) animation.cancel();
    label();
  });
  system.addEventListener('change', () => {
    if (!active()) for (const animation of animations) animation.cancel();
    label();
  });
  new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['lang'] });

  const stars = document.querySelector('.atlas-stars');
  if ('IntersectionObserver' in window) {
    if (stars) new IntersectionObserver(([entry]) => {
      stars.toggleAttribute('data-visible', entry.isIntersecting);
    }).observe(stars);
    const reveal = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        play(target, [{ opacity: .55, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 420);
      }
    }, { threshold: .12 });
    document.querySelectorAll('#atlas-discover, #task-picker, #fields, #directory-title, main > nav')
      .forEach(node => reveal.observe(node));
  }

  const count = document.getElementById('count');
  if (count) {
    let lastCount = count.textContent;
    new MutationObserver(() => {
      if (lastCount === count.textContent) return;
      lastCount = count.textContent;
      play(count, [{ opacity: .6, transform: 'scale(.93)' }, { opacity: 1, transform: 'none' }], 265);
    }).observe(count, { childList: true });
  }

  let themeTimer;
  document.addEventListener('click', event => {
    if (!active()) return;
    const button = event.target.closest('button');
    if (button?.id === 'theme') {
      document.body.classList.add('atlas-theme-transition');
      clearTimeout(themeTimer);
      themeTimer = setTimeout(() => document.body.classList.remove('atlas-theme-transition'), 250);
    }
    if (button?.matches('[data-action="favorite"]')) {
      play(button, [{ transform: 'scale(.83)' }, { transform: 'scale(1.17)', offset: .52 }, { transform: 'none' }], 280);
    }
  }, true);
})();
