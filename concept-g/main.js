/* METHOD//MAGIC concept G, "The funnel".
   One driver: the active stage (0 hero ... 6 review). It sets which funnel steps are widened,
   the spawn rate (how many people see the game), the highlighted level and the readout.
   One clock: a single requestAnimationFrame loop, paused when the funnel is off screen. */
(() => {
  const doc = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* in-page links glide; keyboard focus jumps (no smooth scroll on html) */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });

  /* ---------- nav state ---------- */
  const nav = document.querySelector('[data-nav]');
  const onScrollNav = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScrollNav, { passive: true });
  onScrollNav();

  const navLinks = [...document.querySelectorAll('[data-navlink]')];
  const navTargets = navLinks.map(a => document.getElementById(a.dataset.navlink));
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const i = navTargets.indexOf(e.target);
      if (i < 0) return;
      if (e.isIntersecting) navLinks.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navTargets.forEach(t => t && navIO.observe(t));
  const talk = document.getElementById('talk');
  new IntersectionObserver(es => { if (es[0].isIntersecting) navLinks.forEach(a => a.removeAttribute('aria-current')); }, { rootMargin: '-45% 0px -50% 0px' }).observe(talk);

  /* mobile menu */
  const menuBtn = document.querySelector('[data-menu]');
  if (menuBtn) {
    const setMenu = open => { nav.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- reveals: things fall into place ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const els = document.querySelectorAll('.stage > *, .record__head > *, .game, .clients, .why__grid .h2, .why__list > div, .talk .wrap > *');
    const groups = new Map();
    els.forEach(el => {
      const p = el.parentElement;
      const i = groups.get(p) || 0; groups.set(p, i + 1);
      el.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
      el.setAttribute('data-fall', '');
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  }

  /* ---------- the funnel ---------- */
  const fig = document.querySelector('[data-funnel]');
  const canvas = document.querySelector('[data-canvas]');
  if (!fig || !canvas) return;
  const ctx = canvas.getContext('2d');
  const levelEls = [...document.querySelectorAll('[data-levels] li')];
  const modeEl = document.querySelector('[data-mode]');
  const rk = document.querySelector('[data-rk]');
  const rv = document.querySelector('[data-rv]');
  const stageEls = [...document.querySelectorAll('[data-stage]')];

  const BEFORE = [1, 0.42, 0.12, 0.07, 0.035];
  const AFTER = [1, 0.68, 0.42, 0.28, 0.17];
  //            widened levels, active level, spawn boost, mode, readout
  const STAGES = [
    { open: [], active: -1, boost: 0, mode: 'Players at each step, without a plan', k: 'Every step leaks players', v: 'Most never reach Buy' },
    { open: [], active: -1, boost: 0, mode: 'Where players drop off today', k: 'Before step one', v: 'Aim it at the right players' },
    { open: [0, 1], active: 0, boost: 1, mode: 'With METHOD//MAGIC on step 1', k: 'Cost per wishlist, paid UA', v: '$1 to $1.5' },
    { open: [0, 1, 2], active: 2, boost: 1, mode: 'With METHOD//MAGIC on step 2', k: 'Visit to wishlist', v: '2% → 22%' },
    { open: [0, 1, 2], active: 2, boost: 1.5, mode: 'With METHOD//MAGIC on step 3', k: "Steam's Top 100 Most Wishlisted", v: '6 games' },
    { open: [0, 1, 2, 3], active: 3, boost: 1, mode: 'With METHOD//MAGIC on step 4', k: 'Steam Top Seller', v: '#1' },
    { open: [0, 1, 2, 3, 4], active: 4, boost: 1, mode: 'With METHOD//MAGIC on every step', k: 'Games with 10K+ reviews', v: '15+' },
  ];
  const DEMO_ON = { mode: 'Players at each step, with METHOD//MAGIC', k: 'Every step widens', v: 'More players reach Buy' };

  let W = 0, H = 0, dpr = 1, labelW = 150, cx = 0, maxW = 0, bandH = 0, top0 = 0, mobile = false;
  const widths = BEFORE.slice();
  let target = BEFORE.slice();
  let boost = 0, boostTarget = 0;
  let stage = -1, demoOn = false, demoT = 0;
  let dots = [];
  let spawnAcc = 0;

  const ink = [10, 11, 15], blue = [7, 91, 255], grey = [150, 157, 170];

  let AX = 0, AL = 0, horiz = false;
  function layout() {
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    mobile = W < 560;
    horiz = matchMedia('(max-width: 960px)').matches;
    fig.classList.toggle('is-h', horiz);
    // internal space: x runs across the funnel, y runs along the flow
    if (horiz) { AX = H; AL = W; ctx.setTransform(0, dpr, dpr, 0, 0, 0); }
    else { AX = W; AL = H; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    labelW = horiz ? 0 : Math.min(170, W * 0.27);
    const left = horiz ? 22 : labelW + 20;
    maxW = AX - left - (horiz ? 2 : 0);
    cx = left + maxW / 2;
    top0 = AL * 0.01;
    bandH = (AL * 0.99 - top0) / 5;
    levelEls.forEach((li, i) => {
      const c = (top0 + (i + 0.5) * bandH) + 'px';
      if (horiz) { li.style.left = c; li.style.top = '0px'; li.style.maxWidth = ''; }
      else { li.style.top = c; li.style.left = '0px'; li.style.maxWidth = labelW + 'px'; }
    });
  }
  const yc = i => top0 + (i + 0.5) * bandH;
  const bh = () => bandH * (horiz ? 0.6 : 0.62);
  const half = i => Math.max(widths[i], horiz ? 0.2 : 0) * maxW / 2;

  function spawn() {
    const h = half(0) - 4;
    const x = cx + (Math.random() * 2 - 1) * h;
    dots.push({ x, tx: x, y: yc(0) - bh() / 2 + 2, lv: 0, lost: false, a: 1, vx: 0, sp: 0.85 + Math.random() * 0.3, rel: (x - cx) / Math.max(h, 1) });
  }

  function step(dt) {
    // ease widths and boost toward targets
    const k = 1 - Math.pow(0.0015, dt);
    for (let i = 0; i < 5; i++) widths[i] += (target[i] - widths[i]) * k;
    boost += (boostTarget - boost) * k;

    const rate = (horiz ? 55 : 110) * (1 + 0.7 * boost);
    spawnAcc += rate * dt;
    while (spawnAcc > 1) { spawn(); spawnAcc -= 1; }

    const v = bandH * (horiz ? 1.1 : 0.95);
    const hb = bh() / 2;
    for (const d of dots) {
      if (d.lost) {
        d.x += d.vx * dt; d.y += v * 0.18 * dt; d.a -= dt * 0.9;
        continue;
      }
      d.y += v * d.sp * dt;
      // within the current band, hold position relative to its width (follows widening)
      d.tx = cx + d.rel * (half(d.lv) - 4);
      d.x += (d.tx - d.x) * Math.min(1, dt * 6);
      const next = d.lv + 1;
      if (next <= 4 && d.y >= yc(next) - hb) {
        const pass = widths[next] / widths[d.lv];
        if (Math.random() < pass) {
          d.lv = next;
        } else {
          d.lost = true;
          const side = d.x >= cx ? 1 : -1;
          d.vx = side * (horiz ? 20 + Math.random() * 30 : 40 + Math.random() * 70);
        }
      } else if (next > 4 && d.y > yc(4) + hb) {
        d.a -= dt * 3;
        if (d.a <= 0) d.dead = true;
      }
    }
    if (dots.length > 1400) dots.splice(0, dots.length - 1400);
    dots = dots.filter(d => !d.dead && d.a > 0);
  }

  function draw() {
    ctx.clearRect(0, 0, AX, AL);
    const hb = bh() / 2;
    // bands
    for (let i = 0; i < 5; i++) {
      const w = half(i) * 2, x = cx - w / 2, y = yc(i) - hb;
      const opened = target[i] > BEFORE[i] + 0.001;
      ctx.fillStyle = opened ? 'rgba(7,91,255,0.07)' : 'rgba(10,11,15,0.035)';
      ctx.strokeStyle = (STAGES[stage] && STAGES[stage].active === i) ? 'rgba(7,91,255,0.9)' : (opened ? 'rgba(7,91,255,0.35)' : 'rgba(10,11,15,0.18)');
      ctx.lineWidth = (STAGES[stage] && STAGES[stage].active === i) ? 1.5 : 1;
      roundRect(x, y, w, hb * 2, 3);
      ctx.fill(); ctx.stroke();
      if (widths[i] > BEFORE[i] * 1.15) {
        const gw = BEFORE[i] * maxW;
        ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(10,11,15,0.45)'; ctx.lineWidth = 1;
        roundRect(cx - gw / 2, y + 3, gw, hb * 2 - 6, 2); ctx.stroke(); ctx.restore();
      }
      // connector lines between bands, the funnel's walls
      if (i < 4) {
        const w2 = half(i + 1) * 2;
        ctx.strokeStyle = 'rgba(10,11,15,0.12)'; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, y + hb * 2); ctx.lineTo(cx - w2 / 2, yc(i + 1) - hb);
        ctx.moveTo(cx + w / 2, y + hb * 2); ctx.lineTo(cx + w2 / 2, yc(i + 1) - hb);
        ctx.stroke();
      }
    }
    // dots
    const r = horiz ? 1.6 : 2.3;
    for (const d of dots) {
      const c = d.lost ? grey : (d.lv >= 2 ? blue : ink);
      const a = d.lost ? Math.max(0, d.a) * 0.55 : d.a * (d.lv >= 2 ? 1 : 0.78);
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
      ctx.beginPath(); ctx.arc(d.x, d.y, d.lv >= 3 && !d.lost ? r * 1.25 : r, 0, 6.2832); ctx.fill();
    }
  }
  function roundRect(x, y, w, h, rr) {
    ctx.beginPath();
    ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
  }

  function applyTargets(openList, b) {
    target = BEFORE.map((bw, i) => (openList.includes(i) ? AFTER[i] : bw));
    boostTarget = b;
  }

  function setStage(s) {
    if (s === stage) return;
    stage = s;
    const S = STAGES[s];
    if (s === 0) { demoT = 0; demoOn = false; }
    applyTargets(S.open, S.boost);
    if (s === 0 && reduce) {
      applyTargets([0, 1, 2, 3, 4], 1);
      modeEl.textContent = 'With METHOD//MAGIC; dashed is without'; modeEl.classList.add('is-on');
      rk.textContent = DEMO_ON.k; rv.textContent = DEMO_ON.v;
      levelEls.forEach(li => li.classList.remove('is-active'));
      settle(); return;
    }
    modeEl.textContent = S.mode;
    modeEl.classList.toggle('is-on', s >= 2);
    rk.textContent = S.k; rv.textContent = S.v;
    levelEls.forEach((li, i) => li.classList.toggle('is-active', S.active === i));
    if (reduce) settle();
  }

  function demo(dt) {
    if (stage !== 0) return;
    demoT += dt;
    if (demoT > (demoOn ? 3.6 : 3.2)) {
      demoT = 0; demoOn = !demoOn;
      const S = demoOn ? DEMO_ON : STAGES[0];
      applyTargets(demoOn ? [0, 1, 2, 3, 4] : [], demoOn ? 1 : 0);
      modeEl.textContent = S.mode; modeEl.classList.toggle('is-on', demoOn);
      rk.textContent = S.k; rv.textContent = S.v;
    }
  }

  function currentStage() {
    const line = horiz ? 300 : innerHeight * 0.55;
    let s = 0;
    for (const el of stageEls) if (el.getBoundingClientRect().top < line) s = +el.dataset.stage;
    return s;
  }

  // warm up: fill the funnel before the first frame so it never opens empty
  function settle() {
    for (let i = 0; i < 5; i++) widths[i] = target[i];
    boost = boostTarget;
    dots = [];
    for (let t = 0; t < 7; t += 1 / 30) step(1 / 30);
    draw();
  }

  let visible = true, last = 0, raf = 0;
  function frame(t) {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    setStage(currentStage());
    demo(dt);
    step(dt); draw();
    raf = requestAnimationFrame(frame);
  }

  layout();
  setStage(currentStage());
  settle();

  if (!reduce) {
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    }).observe(fig);
  } else {
    addEventListener('scroll', () => setStage(currentStage()), { passive: true });
  }

  let rt, lastW = W, lastH = H;
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    if (Math.abs(r.width - lastW) < 1 && Math.abs(r.height - lastH) < 1) return;
    lastW = r.width; lastH = r.height;
    clearTimeout(rt);
    rt = setTimeout(() => { layout(); settle(); }, 100);
  }).observe(canvas);
})();
