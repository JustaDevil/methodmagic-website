// Concept C "Level up". One clock drives every meter on the page.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- one clock ----
  const tasks = new Set();
  let running = false;
  const tick = (t) => {
    tasks.forEach((fn) => fn(t));
    if (tasks.size) requestAnimationFrame(tick); else running = false;
  };
  const add = (fn) => { tasks.add(fn); if (!running) { running = true; requestAnimationFrame(tick); } };
  const remove = (fn) => tasks.delete(fn);

  // ---- hero intro: only on a fresh visit, not when arriving from another page of the site ----
  const internal = document.referrer && new URL(document.referrer).origin === location.origin;
  if (internal) root.classList.remove('js');
  else requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  // ---- the level-up meter ----
  const meter = document.querySelector('[data-meter]');
  const num = document.querySelector('[data-meter-num]');
  const badge = document.querySelector('[data-badge]');
  if (meter && num) {
    const from = +meter.dataset.from, to = +meter.dataset.to, max = +meter.dataset.max;
    const segs = [];
    for (let i = 0; i < max; i++) {
      const s = document.createElement('i');
      if (i >= from) s.classList.add('gain');
      s.style.setProperty('--i', i);
      meter.appendChild(s);
      segs.push(s);
    }
    const setValue = (v) => {
      segs.forEach((s, i) => s.classList.toggle('on', i < v));
      num.textContent = v + '%';
      // the number widens as it levels up: width axis 60 to 150
      num.style.setProperty('--w', Math.round(60 + 90 * ((v - from) / (to - from))));
    };

    if (reduce || internal) {
      setValue(to);
      meter.classList.toggle('idle', !reduce);
      badge && badge.classList.add('show');
    } else {
      setValue(from);
      let startAt = 0;
      const stepMs = 40;
      let last = -1;
      let doneAt = 0;
      const run = (t) => {
        if (!startAt) startAt = t + (t < 1200 ? 350 : 120);
        if (!doneAt) {
          const k = Math.floor((t - startAt) / stepMs);
          if (k < 0) return;
          const v = Math.min(to, from + k);
          if (v !== last) { setValue(v); last = v; }
          if (v === to) { doneAt = t; badge && badge.classList.add('show'); meter.classList.add('idle'); remove(run); }
          return;
        }
      };
      // pause the idle loop when the hero is off screen
      new IntersectionObserver(([e]) => { (e.isIntersecting && !doneAt) ? add(run) : remove(run); }).observe(meter);
    }
  }

  // ---- XP bar = scroll progress ----
  const xp = document.querySelector('.xp');
  if (xp) {
    let lastY = -1;
    const xpTask = () => {
      const y = scrollY;
      if (y === lastY) return;
      lastY = y;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? y / max : 0;
      // snap to segments of 2.5%
      xp.style.setProperty('--p', (Math.round(p * 40) / 40).toFixed(3));
    };
    add(xpTask);
  }

  // ---- high scores count up when seen ----
  const counters = document.querySelectorAll('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || '';
        const t0 = performance.now(), dur = 600 + end * 30;
        const job = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          el.innerHTML = Math.round(end * k) + (suf ? suf.replace('+', '<small>+</small>') : '');
          if (k === 1) remove(job);
        };
        el.innerHTML = '0' + (suf ? suf.replace('+', '<small>+</small>') : '');
        add(job);
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => io.observe(c));
  }

  // ---- China beats: creator waves around four campaign beats ----
  const beats = document.querySelector('[data-beats]');
  if (beats) {
    const n = innerWidth < 600 ? 32 : 56;
    const peaks = [[0.125, 0.45], [0.375, 0.62], [0.625, 0.78], [0.875, 1]];
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n;
      let h = 0.05;
      peaks.forEach(([px, ph]) => { h = Math.max(h, ph * Math.exp(-Math.pow((x - px) / 0.05, 2))); });
      const b = document.createElement('i');
      b.style.setProperty('--h', Math.max(4, Math.round(h * 100)));
      b.style.setProperty('--i', i);
      if (peaks.some(([px]) => Math.abs(x - px) < 0.5 / n)) b.classList.add('peak');
      beats.appendChild(b);
    }
  }

  // ---- current section in the nav ----
  const links = [...document.querySelectorAll('[data-spy]')];
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const a = map.get(e.target.id);
      if (!a) return;
      if (e.isIntersecting) {
        links.forEach((l) => l.removeAttribute('aria-current'));
        a.setAttribute('aria-current', 'true');
      } else if (a.getAttribute('aria-current')) {
        a.removeAttribute('aria-current');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); s && spy.observe(s); });
})();
