'use strict';

(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const modes = ['cinematic', 'balanced', 'minimal', 'off'];
  const menu = document.getElementById('atlas-motion-menu');
  const choices = menu ? [...menu.querySelectorAll('[data-motion-value]')] : [];
  const running = new Set();
  const hero = document.querySelector('.atlas-hero');
  const canvas = hero?.querySelector('canvas');
  const ctx = canvas?.getContext('2d', { alpha: true });
  let saved;
  try { saved = localStorage.getItem('atlasMotion'); } catch {}
  let mode = modes.includes(saved) ? saved : 'balanced';
  let size = { width: 0, height: 0 };
  let stars = [];
  let frame = 0, previous = 0, elapsed = 0, nextMeteor = 3.5;
  let visible = true, meteor;
  let sceneReady = false;
  let px = 0, py = 0, targetX = 0, targetY = 0;
  const enabled = () => !system.matches && mode !== 'off' && !document.hidden;
  const immersive = () => enabled() && mode !== 'minimal';
  // Touch devices in balanced mode animate two composited layers instead of repainting a canvas.
  const canvasActive = () => immersive() && (fine.matches || mode === 'cinematic');

  function play(node, frames, duration) {
    if (!enabled() || !node?.animate) return;
    const animation = node.animate(frames, { duration: mode === 'minimal' ? 150 : duration, easing: 'cubic-bezier(.2,.7,.2,1)' });
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
  }

  function resize() {
    if (!ctx) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    if (stars.length && size.width === width && size.height === height) return;
    const ratio = Math.min(devicePixelRatio || 1, fine.matches ? 1.5 : mode === 'cinematic' ? 1.25 : 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    size = { width, height };
    const count = fine.matches ? (mode === 'cinematic' ? 132 : 84) : (mode === 'cinematic' ? 64 : 43);
    stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width, y: Math.random() * height, layer: i % 3 + 1,
      phase: Math.random() * Math.PI * 2
    }));
    draw(0);
  }

  function draw(dt) {
    const { width, height } = size;
    ctx.clearRect(0, 0, width, height);
    const light = document.body.classList.contains('light');
    const wrap = (n, max) => (n + max) % max;
    ctx.fillStyle = light ? '#036d83' : '#b1f9ff';
    px += (targetX - px) * Math.min(1, dt * 6);
    py += (targetY - py) * Math.min(1, dt * 6);
    for (const star of stars) {
      const depth = star.layer;
      star.x = wrap(star.x + dt * depth * 6, width);
      star.y = wrap(star.y - dt * depth * 2.8, height);
      ctx.globalAlpha = (light ? .48 : .8) * (.63 + .25 * Math.sin(elapsed * 1.25 + star.phase));
      const r = .54 + depth * .32;
      ctx.fillRect(wrap(star.x + px * depth * 8, width), wrap(star.y + py * depth * 7, height), r, r);
    }
    if (elapsed >= nextMeteor) {
      meteor = { x: width * (.25 + Math.random() * .67), y: height * .08, start: elapsed };
      nextMeteor = elapsed + 6 + Math.random() * 9;
    }
    if (meteor) {
      const age = (elapsed - meteor.start) / 1.05;
      if (age >= 1) meteor = null;
      else {
        const x = meteor.x - age * Math.min(width * .56, 410), y = meteor.y + age * height * .63;
        const trail = ctx.createLinearGradient(x, y, x + 84, y - 42);
        trail.addColorStop(0, light ? '#007892' : '#e7ffff');
        trail.addColorStop(1, '#65eafa00');
        ctx.globalAlpha = Math.sin(age * Math.PI) * .76;
        ctx.strokeStyle = trail;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 84, y - 42); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    if (!canvasActive() || !visible || !size.width || !size.height) return;
    const interval = fine.matches ? 15 : mode === 'cinematic' ? 30 : 50;
    if (!previous || now - previous >= interval) {
      const dt = previous ? Math.min(.1, (now - previous) / 1000) : 0;
      elapsed += dt;
      draw(dt);
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
    const effective = system.matches ? 'off' : mode;
    if (root.dataset.motion !== effective) root.dataset.motion = effective;
    root.toggleAttribute('data-motion-paused', document.hidden);
    if (!enabled()) for (const animation of running) animation.cancel();
    if (ctx && canvasActive() && visible && sceneReady) {
      resize();
      if (stars.length) frame = requestAnimationFrame(tick);
    }
    if (menu) {
      const labels = root.lang === 'ar' ? ['سينمائي', 'متوازن', 'بسيط', 'إيقاف'] : ['Cinematic', 'Balanced', 'Minimal', 'Off'];
      const current = menu.querySelector('#atlas-motion-current');
      const label = labels[modes.indexOf(effective)];
      if (current.textContent !== label) current.textContent = label;
      menu.querySelector('#atlas-motion-system').hidden = !system.matches;
      for (const choice of choices) {
        choice.disabled = system.matches;
        choice.setAttribute('aria-pressed', String(choice.dataset.motionValue === effective));
      }
    }
  }

  for (const choice of choices) choice.addEventListener('click', () => {
    mode = choice.dataset.motionValue;
    try { localStorage.setItem('atlasMotion', mode); } catch {}
    stars = [];
    menu.open = false;
    menu.querySelector('summary').focus({ preventScroll: true });
    sync();
  });
  system.addEventListener('change', sync);
  fine.addEventListener('change', () => { stars = []; sync(); });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); frame = 0; });
  window.addEventListener('pageshow', sync);
  if (menu) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['lang'] });

  const selector = 'main > section, main > nav, main > h1, #fields h2, #directory-title, #grid article, #content > *, #content .profile-section, .workspace-card';
  if ('IntersectionObserver' in window) {
    if (hero) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      hero.toggleAttribute('data-visible', visible);
      sync();
    }).observe(hero);
    const seen = new WeakSet();
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }, index) => {
        if (!isIntersecting) return;
        reveal.unobserve(target);
        seen.add(target);
        const rtl = root.dir === 'rtl';
        const transform = mode === 'minimal' ? 'none' : target.matches('h1,h2') ? 'translateX(' + (rtl ? 11 : -11) + 'px)'
          : target.matches('article') ? 'translateY(' + (10 + (index % 4) * 3) + 'px) scale(.99)' : 'translateY(13px)';
        play(target, [{ opacity: .63, transform }, { opacity: 1, transform: 'none' }], 360 + (index % 4) * 28);
      });
    }, { threshold: .08 });
    const observe = node => {
      if (node.nodeType !== 1) return;
      if (node.matches(selector) && !seen.has(node)) reveal.observe(node);
      node.querySelectorAll(selector).forEach(item => { if (!seen.has(item)) reveal.observe(item); });
    };
    observe(document.body);
    const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(observe)));
    for (const target of document.querySelectorAll('#grid, #content, .workspace')) observer.observe(target, { childList: true, subtree: true });
  }
  if (canvas) {
    const startScene = () => {
      sceneReady = true;
      if ('ResizeObserver' in window) new ResizeObserver(() => {
        if (canvasActive() && visible) resize();
      }).observe(canvas);
      sync();
    };
    // Keep the CSS star layer visible while the page paints and becomes interactive.
    const schedule = () => {
      if ('requestIdleCallback' in window) requestIdleCallback(startScene, {timeout: 1200});
      else requestAnimationFrame(startScene);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, {once:true});
  }

  hero?.addEventListener('pointermove', event => {
    if (!immersive() || !fine.matches || event.pointerType === 'touch') return;
    const box = hero.getBoundingClientRect();
    targetX = (event.clientX - box.left) / box.width - .5;
    targetY = (event.clientY - box.top) / box.height - .5;
    hero.style.setProperty('--hero-x', targetX * 12 + 'px');
    hero.style.setProperty('--hero-y', targetY * 9 + 'px');
  }, { passive: true });
  hero?.addEventListener('pointerleave', () => {
    targetX = targetY = 0;
    hero.style.removeProperty('--hero-x');
    hero.style.removeProperty('--hero-y');
  });
  const grid = document.getElementById('grid');
  let tilted, pending = 0;
  const reset = () => {
    cancelAnimationFrame(pending);
    tilted?.removeAttribute('data-tilt');
    tilted = null;
  };
  grid?.addEventListener('pointermove', event => {
    if (!immersive() || !fine.matches || event.pointerType === 'touch') return;
    const card = event.target.closest('article');
    if (tilted !== card) reset();
    if (!card) return;
    tilted = card;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      card.style.setProperty('--tilt-x', (y - .5) * -7 + 'deg');
      card.style.setProperty('--tilt-y', (x - .5) * 8 + 'deg');
      card.style.setProperty('--pointer-x', x * 100 + '%');
      card.style.setProperty('--pointer-y', y * 100 + '%');
      card.setAttribute('data-tilt', '');
    });
  }, { passive: true });
  grid?.addEventListener('pointerleave', reset);

  const count = document.getElementById('count');
  if (count) {
    let last = count.textContent;
    new MutationObserver(() => {
      if (last === count.textContent) return;
      last = count.textContent;
      play(count, [{ opacity: .55, transform: 'scale(.93)' }, { opacity: 1, transform: 'none' }], 260);
    }).observe(count, { childList: true });
  }
  let themeTimer;
  document.addEventListener('click', event => {
    if (!enabled()) return;
    const button = event.target.closest('button');
    if (button?.id === 'theme') {
      document.body.classList.add('atlas-theme-transition');
      clearTimeout(themeTimer);
      themeTimer = setTimeout(() => document.body.classList.remove('atlas-theme-transition'), 260);
    }
    if (!button || button.disabled) return;
    if (button.matches('[data-action="favorite"], [data-action="compare"]')) {
      play(button, [{ scale: '.85' }, { scale: '1.15', offset: .54 }, { scale: '1' }], 270);
    } else {
      button.classList.remove('atlas-tap');
      requestAnimationFrame(() => { if (enabled()) button.classList.add('atlas-tap'); });
    }
  }, true);
  sync();
})();
