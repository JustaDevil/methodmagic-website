/* Concept F: one clock. Hero curve plots itself, then scroll drives the plan's playhead. */
(() => {
  const d = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* hero: plot the curve, reveal each result as the line reaches it */
  const plot = document.getElementById('plot');
  const line = plot && plot.querySelector('.line');
  const marks = plot ? [...plot.querySelectorAll('.mark-pt')] : [];
  const pins = plot ? [...plot.querySelectorAll('.pins li')] : [];
  const dot = plot && plot.querySelector('.dot');
  const xs = marks.map(m => parseFloat(m.style.getPropertyValue('--x')));
  const DRAW = 1200;
  let t0 = null, introDone = reduce || !line;

  /* plan: playhead over the Gantt */
  const plan = document.getElementById('plan');
  const rows = plan ? [...plan.querySelectorAll('.rows li')] : [];
  const bars = rows.map(r => r.querySelector('.bar'));
  const span = rows.map(r => [+r.dataset.a, +r.dataset.b + 1]);
  const phs = plan ? [...plan.querySelectorAll('.ph')] : [];
  const caps = plan ? [...plan.querySelectorAll('.cap')] : [];
  const head = plan && plan.querySelector('.head');
  const N = phs.length;
  let lastPhase = -1, dirty = true;

  function intro(now) {
    if (t0 === null) t0 = now;
    const k = clamp((now - t0) / DRAW);
    const e = ease(k);
    line.style.setProperty('--draw', String(1 - e));
    line.parentNode.querySelector('.area').style.setProperty('--area', String(e));
    xs.forEach((x, i) => {
      const o = e >= x - 0.02 ? 1 : 0;
      marks[i].style.setProperty('--o', o);
      if (pins[i]) pins[i].style.setProperty('--o', o);
    });
    dot.style.setProperty('--o', e > 0.98 ? 1 : 0);
    if (k >= 1) { introDone = true; line.parentNode.classList.add('live'); }
  }

  function updatePlan() {
    if (!plan || reduce) return;
    const r = plan.getBoundingClientRect();
    const pin = plan.querySelector('.plan-pin').offsetHeight;
    const p = clamp(-r.top / Math.max(1, r.height - pin));
    const pos = p * N * 0.999;
    head.style.setProperty('--p', p.toFixed(4));
    head.style.setProperty('--ht', plan.querySelector('.phases').offsetHeight + 'px');
    rows.forEach((row, i) => {
      const [a, b] = span[i];
      bars[i].style.setProperty('--f', clamp((pos - a) / (b - a)).toFixed(3));
      row.classList.toggle('on', pos >= a && pos < b);
    });
    const ph = Math.min(N - 1, Math.floor(pos));
    if (ph !== lastPhase) {
      lastPhase = ph;
      phs.forEach((el, i) => el.classList.toggle('on', i === ph));
      caps.forEach((el, i) => el.classList.toggle('on', i === ph));
    }
  }

  function tick(now) {
    if (!introDone) intro(now);
    if (dirty) { dirty = false; updatePlan(); }
    requestAnimationFrame(tick);
  }

  if (!reduce) {
    if (line) {
      line.style.setProperty('--draw', '1');
      marks.concat(pins, [dot]).forEach(el => el.style.setProperty('--o', 0));
    }
    addEventListener('scroll', () => { dirty = true; }, { passive: true });
    addEventListener('resize', () => { dirty = true; });
    requestAnimationFrame(tick);
  } else if (caps.length) {
    caps.forEach(c => c.classList.add('on'));
  }

  /* phone: the section row tucks away while scrolling down */
  const top = document.querySelector('.top');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) { top.classList.toggle('tuck', y > 160 && y > lastY); lastY = y; }
  }, { passive: true });

  /* result bars grow when they come into view */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.35 });
  document.querySelectorAll('.res-conv, .res-cpm').forEach(el => io.observe(el));

  /* nav: mark the section in view */
  const links = [...document.querySelectorAll('.top nav a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  secs.push(document.getElementById('talk'));
  const nio = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach((a, i) => a.setAttribute('aria-current', secs[i] === en.target ? 'true' : 'false'));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && nio.observe(s));
})();
