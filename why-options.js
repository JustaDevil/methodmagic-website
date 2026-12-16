/* Why us, three versions (prototype). Builds the wishlist growth chart for the
   visible version and plays it once when it scrolls into view.
   PLACEHOLDER DATA: one made-up campaign (weekly wishlist gains, in thousands),
   to be replaced with a real game's curve before shipping. */
(function initWhyOptions() {
  const root = document.getElementById('why');
  if (!root) return;

  // weekly gains (K): announce spike, steady climb after the page rebuild,
  // a creator wave, Next Fest, then the pre-launch push
  const GAINS = [1, 1, 1.5, 18, 8, 4, 3, 2.5, 2, 2,
    5, 5.5, 6, 6, 6.5, 6.5, 7, 7,
    26, 15, 9, 8, 7.5, 7, 7, 7, 7,
    48, 22, 10, 8, 8, 8, 8, 9, 10, 12,
    14, 18, 24];
  const CUM = []; GAINS.reduce((s, g, i) => (CUM[i] = s + g), 0);
  const N = CUM.length, TOTAL = CUM[N - 1], YMAX = 400;
  const BEATS = [
    [3, 'Announce', '<b>Announce</b> trailer'],
    [10, 'Page rebuild', 'Store page <b>rebuild</b>'],
    [18, 'Creator wave', '<b>Creator</b> wave'],
    [27, 'Next Fest', '<b>Next Fest</b> demo'],
    [N - 1, 'Launch', '<b>Launch</b> week'],
  ];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const fmtK = (v) => Math.round(v) + 'K';
  const fmtFull = (v) => Math.round(v * 1000).toLocaleString('en-US');
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const valueAt = (p) => {               // cumulative value at progress p (0..1 along the weeks)
    const x = p * (N - 1), i = Math.floor(x), f = x - i;
    return i >= N - 1 ? TOTAL : CUM[i] + (CUM[i + 1] - CUM[i]) * f;
  };

  function svg(w, h, html) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = html;
    return s;
  }

  /* ---------- line chart (board: site blue; dawn: gold first light) ---------- */
  function lineChart(fig, look) {
    const dawn = look === 'dawn', plotW = Math.max(300, fig.querySelector('.wy-plot').clientWidth);
    // the viewBox is the plot's own size in CSS pixels, so labels stay 12-13px on every screen
    const W = Math.round(plotW), H = Math.round(dawn ? Math.min(340, Math.max(260, W * 0.3)) : Math.min(380, Math.max(260, W * 0.62)));
    const L = 46, R = dawn ? 24 : (W < 420 ? 58 : 74), T = 48, B = 30, pw = W - L - R, ph = H - T - B;
    const X = (i) => L + (i / (N - 1)) * pw, Y = (v) => T + ph - (v / YMAX) * ph;
    const pts = CUM.map((v, i) => [X(i), Y(v)]);
    // smooth, monotone-ish curve through the weekly points
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < N; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
      d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    }
    const area = `${d} L${X(N - 1)},${T + ph} L${L},${T + ph} Z`;
    const id = Math.random().toString(36).slice(2, 7);
    let grid = '';
    for (let v = 100; v <= YMAX; v += 100) grid += `<line class="wyl-grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="0" y="${Y(v) + 4}">${v}K</text>`;
    const beatCls = dawn ? 'wyd-beat' : 'wyl-beat';
    const beats = BEATS.slice(0, 4).map(([i, label], k) => {
      const x = X(i), y = Y(CUM[i]), up = 22 + (k % 2) * 20;
      const anchor = x > W - R - 70 ? 'end' : x < L + 60 ? 'start' : 'middle';
      return `<g class="${beatCls}" data-i="${i}" opacity="0"><line x1="${x}" x2="${x}" y1="${y - up + 6}" y2="${T + ph}"/><circle cx="${x}" cy="${y}" r="4.5"/>${W < 520 && k === 1 ? '' : `<text x="${x}" y="${y - up}" text-anchor="${anchor}">${label}</text>`}</g>`;
    }).join('');
    const end = dawn ? '' : `<g class="wyl-end" opacity="0"><circle class="wyl-ping" cx="${X(N - 1)}" cy="${Y(TOTAL)}" r="5"/><circle cx="${X(N - 1)}" cy="${Y(TOTAL)}" r="5"/><text x="${X(N - 1) + 12}" y="${Y(TOTAL) + 10}" class="wy-num-svg">0K</text><text class="wyl-end-s" x="${X(N - 1) + 13}" y="${Y(TOTAL) + 30}">wishlists</text></g>`;
    const defs = dawn
      ? `<linearGradient id="wydFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd24a" stop-opacity="0.42"/><stop offset="0.55" stop-color="#ff9a3d" stop-opacity="0.16"/><stop offset="1" stop-color="#8a3b37" stop-opacity="0"/></linearGradient>
         <linearGradient id="wydStroke" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#dc744f"/><stop offset="0.6" stop-color="#ff9a3d"/><stop offset="1" stop-color="#ffd24a"/></linearGradient>`
      : `<linearGradient id="wylFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#075BFF" stop-opacity="0.32"/><stop offset="1" stop-color="#075BFF" stop-opacity="0"/></linearGradient>`;
    const s = svg(W, H, `<defs>${defs}<clipPath id="c${id}"><rect x="0" y="0" width="0" height="${H}"/></clipPath></defs>
      ${grid}<line class="wyl-base" x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}"/>
      <text x="${L}" y="${H - 6}">Week 1</text><text x="${W - R}" y="${H - 6}" text-anchor="end">Week ${N}</text>
      <g clip-path="url(#c${id})"><path class="${dawn ? 'wyl-darea' : 'wyl-area'}" d="${area}"/><path class="${dawn ? 'wyl-dline' : 'wyl-line'}" d="${d}"/></g>
      ${beats}${end}`);
    const plot = fig.querySelector('.wy-plot'); plot.replaceChildren(s);
    const clip = s.querySelector(`#c${id} rect`), bs = [...s.querySelectorAll('[data-i]')];
    const endG = s.querySelector('.wyl-end'), endTxt = s.querySelector('.wy-num-svg');
    const num = fig.querySelector('.wy-num');
    return (p) => {
      const v = valueAt(p), x = L + p * pw;
      clip.setAttribute('width', x + 3);
      bs.forEach((g) => g.setAttribute('opacity', p * (N - 1) >= +g.dataset.i - 0.01 ? 1 : 0));
      bs.forEach((g) => { g.style.transition = 'opacity 400ms'; });
      if (endG) { endG.setAttribute('opacity', p > 0.02 ? 1 : 0); endG.setAttribute('transform', `translate(${x - X(N - 1)},${Y(v) - Y(TOTAL)})`); endTxt.textContent = fmtK(v); }
      if (num) num.textContent = fmtK(v);
    };
  }

  /* ---------- pixel chart (the hero's 16-bit cloud tones, stacking up) ---------- */
  const TONES = ['#5f282a', '#8a3b37', '#b65444', '#dc744f', '#f79a62', '#ffc183', '#ffdfb0'];
  function pixelChart(fig) {
    const W = Math.round(Math.max(300, fig.querySelector('.wy-plot').clientWidth)), H = Math.round(Math.min(360, Math.max(280, W * 0.58))), L = 44, R = 6, T = 64, B = 26, pw = W - L - R, ph = H - T - B;
    const cw = pw / N, bw = Math.max(4, Math.floor(cw) - 3), bh = 7, gap = 2, rows = Math.floor(ph / (bh + gap));
    const beatSet = new Map(BEATS.map((b) => [b[0], b]));
    let grid = '';
    for (let v = 100; v <= YMAX; v += 100) {
      const y = T + ph - (v / YMAX) * ph;
      grid += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="rgba(238,239,245,0.07)" stroke-dasharray="2 4"/><text x="0" y="${y + 4}">${v}K</text>`;
    }
    let cols = '';
    CUM.forEach((v, i) => {
      const n = Math.max(1, Math.round((v / YMAX) * rows)), x = Math.round(L + i * cw + (cw - bw) / 2);
      let g = `<g data-c="${i}">`;
      for (let r = 0; r < n; r++) {
        const y = T + ph - (r + 1) * (bh + gap) + gap;
        const top = r === n - 1, k = Math.min(TONES.length - 1, Math.floor((r / rows) * TONES.length * 1.15));
        const fill = top ? (beatSet.has(i) ? '#ffd24a' : '#fff5e0') : TONES[k];
        g += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="${fill}" data-r="${r}"/>`;
      }
      cols += g + '</g>';
    });
    const s = svg(W, H, `${grid}<line x1="${L}" x2="${W - R}" y1="${T + ph + 1}" y2="${T + ph + 1}" stroke="rgba(238,239,245,0.2)"/>
      <text x="${L}" y="${H - 4}">Week 1</text><text x="${W - R}" y="${H - 4}" text-anchor="end">Week ${N}</text>${cols}`);
    const plot = fig.querySelector('.wy-plot'); plot.replaceChildren(s);
    // bubbles: one at a time, like the hero's questions; the last one stays
    const bubbles = BEATS.map(([i, , html]) => {
      const b = document.createElement('p');
      b.className = 'wyp-bubble'; b.innerHTML = html; b.setAttribute('aria-hidden', 'true');
      const n = Math.max(1, Math.round((CUM[i] / YMAX) * rows));
      const cx = L + i * cw + cw / 2, cy = T + ph - n * (bh + gap);
      b.style.left = (cx / W * 100) + '%'; b.style.top = (cy / H * 100) + '%';
      if (cx / W > 0.6) b.classList.add('is-flip');
      b.dataset.i = i; plot.appendChild(b);
      return b;
    });
    const gs = [...s.querySelectorAll('[data-c]')].map((g) => [...g.children]);
    const num = fig.querySelector('.wy-num');
    return (p) => {
      const at = p * (N - 1), sweep = p * (N + 0.6);
      gs.forEach((rects, i) => {
        // each column builds block by block as the sweep passes it
        const f = Math.max(0, Math.min(1, (sweep - i) / 1.6)), show = Math.ceil(f * rects.length);
        rects.forEach((r, k) => r.setAttribute('visibility', k < show ? 'visible' : 'hidden'));
      });
      let cur = -1;
      bubbles.forEach((b, k) => { if (at >= +b.dataset.i - 0.01) cur = k; });
      bubbles.forEach((b, k) => b.classList.toggle('is-in', k === cur));
      if (num) num.textContent = fmtFull(valueAt(p));
    };
  }

  /* ---------- play once on view ---------- */
  const builders = { board: (f) => lineChart(f, 'board'), pixel: pixelChart, dawn: (f) => lineChart(f, 'dawn') };
  let raf = 0;
  function play(v, instant) {
    cancelAnimationFrame(raf); clearInterval(loop);
    const fig = v.querySelector('.wy-chart');
    const draw = builders[v.dataset.v](fig);
    fig.classList.remove('is-done');
    if (instant || reduce) { draw(1); fig.classList.add('is-done'); return; }
    draw(0);
    const t0 = performance.now(), dur = 3200;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      draw(ease(k));
      if (k < 1) raf = requestAnimationFrame(tick); else { fig.classList.add('is-done'); if (fig.dataset.chart === 'pixel') loopBubbles(fig); }
    };
    raf = requestAnimationFrame(tick);
  }

  // pixel: once built, the beats keep popping one at a time, like the hero's questions
  let loop = 0;
  function loopBubbles(fig) {
    clearInterval(loop);
    const bs = [...fig.querySelectorAll('.wyp-bubble')];
    let k = bs.length - 1;
    loop = setInterval(() => {
      if (!fig.offsetParent) return clearInterval(loop);
      bs[k].classList.remove('is-in');
      k = (k + 1) % bs.length;
      void bs[k].offsetWidth; bs[k].classList.add('is-in');
    }, 2200);
  }

  const versions = [...root.querySelectorAll('.wy-v')];
  const current = () => versions.find((v) => v.offsetParent !== null) || versions[0];
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting || e.target.classList.contains('is-in')) return;
      e.target.classList.add('is-in');
      setTimeout(() => play(e.target), 250);
    });
  }, { threshold: 0.3 });
  versions.forEach((v) => io.observe(v));

  // rebuild on resize (the dawn chart changes shape on phones)
  let rw = innerWidth;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - rw) < 40) return; rw = innerWidth;
    const v = current(); if (v.classList.contains('is-in')) play(v, true);
  });

  /* ---------- board: the cells take turns, like the What we do tabs ---------- */
  const cells = root.querySelector('.wyb-cells');
  if (cells) {
    const items = [...cells.querySelectorAll('li')], thumb = cells.querySelector('.wyb-thumb');
    let on = 0, timer = 0, hover = false;
    const set = (k) => {
      on = k;
      items.forEach((li, j) => li.classList.toggle('is-on', j === k));
      const li = items[k];
      thumb.style.setProperty('--tx', li.offsetLeft + 'px');
      thumb.style.setProperty('--tw', li.offsetWidth + 'px');
      thumb.style.setProperty('--th', getComputedStyle(li).getPropertyValue('--hue'));
    };
    const cycle = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!hover) set((on + 1) % items.length); }, 3200); };
    items.forEach((li, k) => {
      li.addEventListener('mouseenter', () => { hover = true; set(k); });
      li.addEventListener('mouseleave', () => { hover = false; });
    });
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(on); cycle(); } else clearInterval(timer); }, { threshold: 0.3 }).observe(cells);
    addEventListener('resize', () => set(on));
  }

  /* ---------- pixel: the plaque's studio names light up gold in turn ---------- */
  const plaque = root.querySelector('.wyp-plaque');
  if (plaque && !reduce) {
    const names = [...plaque.querySelectorAll('b')];
    let k = 0;
    setInterval(() => {
      if (!plaque.offsetParent) return;
      names.forEach((b, j) => {
        b.style.background = j === k ? 'var(--wy-gold)' : '';
        b.style.color = j === k ? '#0b0c12' : '';
        b.style.boxShadow = j === k ? '0 3px 0 var(--hq-gold-deep, #c99a12)' : '';
        b.style.padding = '0 4px'; b.style.margin = '0 -2px';
      });
      k = (k + 1) % names.length;
    }, 1400);
  }

  /* ---------- preview switcher ---------- */
  const sw = document.querySelector('.wy-switch');
  function pick() {
    const h = location.hash.slice(1), v = ['board', 'pixel', 'dawn'].includes(h) ? h : 'board';
    document.documentElement.dataset.why = v;
    if (sw) sw.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', a.hash === '#' + v));
    const el = current();
    if (el.classList.contains('is-in')) play(el);
    if (['board', 'pixel', 'dawn'].includes(h)) root.scrollIntoView({ block: 'start' });
  }
  addEventListener('hashchange', pick);
  pick();
})();
