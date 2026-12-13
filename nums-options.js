/* The Numbers — three options for review (preview page only).
   Loaded after script.js, so `reduced` and `lenis` are in scope. */
(function numsOptions() {
  const STATS = [
    { t: '5M+', cap: 'wishlists across dozens of games' },
    { t: '15+', cap: 'games with 10K+ reviews' },
    { t: '2% → 22%', cap: 'visit-to-wishlist, a real Steam store-page optimization' },
    { t: '#1', cap: 'Steam Top Seller, Pathfinder: Wrath of the Righteous' },
    { t: '$1–1.5', cap: 'cost per wishlist, paid UA' },
    { t: '6', cap: "games in Steam's Top 100 Most Wishlisted" },
  ];
  const N = STATS.length;
  const OPTS = ['now', 'stars'];
  const LABEL = { now: 'Now', stars: 'Star count' };
  const SECTION = { now: '.nums', stars: '.nx-stars' };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const started = {};
  const onScrollAll = [];

  function listen(fn) {
    let raf = 0;
    const run = () => { raf = 0; fn(); };
    const kick = () => { if (!raf) raf = requestAnimationFrame(run); };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    if (lenis) lenis.on('scroll', kick);
    onScrollAll.push(kick);
    kick();
  }

  function trackProgress(track) {
    const r = track.getBoundingClientRect();
    const max = r.height - innerHeight;
    return max > 0 ? clamp(-r.top / max, 0, 1) : 0;
  }

  /* ---------- Switcher ---------- */
  function show(opt, jump) {
    root.dataset.nums = opt;
    OPTS.forEach((o) => {
      const el = document.querySelector(SECTION[o]);
      if (el) el.id = o === opt ? 'results' : '';
    });
    document.querySelectorAll('.nx-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.opt === opt)));
    if (!started[opt]) { started[opt] = true; INIT[opt](); }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    onScrollAll.forEach((k) => k());
    dispatchEvent(new Event('resize'));
    try { history.replaceState(null, '', '#' + opt); } catch (e) {}
    if (jump) {
      const el = document.querySelector(SECTION[opt]);
      const y = el.getBoundingClientRect().top + scrollY - 84;
      if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
    }
  }

  const bar = document.createElement('div');
  bar.className = 'nx-switch';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Numbers section option');
  bar.innerHTML = '<span>Numbers</span>' + OPTS.map((o) => '<button type="button" data-opt="' + o + '">' + LABEL[o] + '</button>').join('');
  document.body.appendChild(bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) show(b.dataset.opt, true);
  });


  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ioe = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ======================================================================
     Star count
     ====================================================================== */
  function initStars() {
    const track = document.getElementById('stTrack');
    const pin = track.querySelector('.st-pin');
    const field = document.getElementById('stField');
    const items = [...track.querySelectorAll('.st-item')];
    const kicker = track.querySelector('.nums-kicker');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'st-lines');
    const path = document.createElementNS(NS, 'path');
    svg.appendChild(path);
    field.appendChild(svg);

    const stars = [];
    for (let i = 0; i <= 100; i++) {
      const el = document.createElement('i');
      el.className = i === 100 ? 'st-star st-pole' : 'st-star';
      (i === 100 ? pin : field).appendChild(el); // first place sits above the words' backing
      stars.push(el);
    }
    let pos = [];

    // Spread 100 stars over the open sky: below the heading, above the hills,
    // never behind the words. Seeded, so it is the same sky on every visit.
    function layout() {
      const W = pin.clientWidth, H = pin.clientHeight;
      if (!W || !H) return;
      const S = innerWidth < 700 ? 3 : 4;
      const pr = pin.getBoundingClientRect();
      const box = (el) => { const r = el.getBoundingClientRect(); return [r.left - pr.left, r.top - pr.top, r.right - pr.left, r.bottom - pr.top]; };
      const vis = items.map((it) => { const v = it.style.visibility; it.style.visibility = 'hidden'; return v; });
      const words = items.map((it) => box(it));
      const kb = box(kicker);
      const top = kb[3] + 28, bottom = H * (W > 900 ? 0.7 : 0.74), left = 20, right = W - 20;
      const pad = 28;
      const block = (x, y) => y > Math.min(...words.map((w) => w[1])) - pad && x < Math.max(...words.map((w) => w[2])) + pad;
      const rnd = ((s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(1127);
      const area = (right - left) * (bottom - top);
      let dmin = Math.sqrt(area / 100) * 0.62;
      pos = [];
      let tries = 0;
      while (pos.length < 100 && tries < 20000) {
        tries++;
        if (tries % 4000 === 0) dmin *= 0.85;
        const x = left + rnd() * (right - left), y = top + rnd() * (bottom - top);
        if (block(x, y)) continue;
        if (pos.some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 < dmin * dmin)) continue;
        pos.push([Math.round(x / S) * S, Math.round(y / S) * S]);
      }
      // Clusters: a group of stars right beside its figure, so the count reads at a glance
      clusterRank = {};
      items.forEach((it, k) => {
        if (!it.dataset.cluster) return;
        const fb = box(it.querySelector('.st-fig'));
        const c = W > 900
          ? [Math.min(W - 120, fb[2] + W * 0.14), fb[1] + (fb[3] - fb[1]) * 0.2]
          : [W * 0.62, top + (bottom - top) * 0.55];
        const byD = pos.slice(0, 100).map((q, i) => i).sort((a, b) => ((pos[a][0] - c[0]) ** 2 + (pos[a][1] - c[1]) ** 2) - ((pos[b][0] - c[0]) ** 2 + (pos[b][1] - c[1]) ** 2));
        const rk = new Array(100);
        byD.forEach((s, r) => { rk[s] = r; });
        clusterRank[k] = rk;
      });
      // First place: its own star, beside the #1
      const one = items.findIndex((it) => it.dataset.one);
      if (one >= 0) {
        const fb = box(items[one].querySelector('.st-fig'));
        pos[100] = [Math.round(Math.min(W - 36, fb[2] + Math.max(40, (fb[3] - fb[1]) * 0.4))), Math.round((fb[1] + fb[3]) / 2)];
      }
      // 2% to 22%: the 22 stars nearest a line that climbs from the words to the top right,
      // lit from the bottom up, so the constellation is the climb
      const textRight = Math.max(...words.map((w) => w[2]));
      const ax = textRight > W * 0.7 ? 40 : Math.min(W * 0.5, textRight + 40), ay = bottom - 10; // phone: the words sit under the sky, so climb across all of it
      const bx = W - 40, by = top + 10;
      const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
      const dist = (q) => { const u = clamp(((q[0] - ax) * dx + (q[1] - ay) * dy) / len2, 0, 1); return (q[0] - ax - u * dx) ** 2 + (q[1] - ay - u * dy) ** 2; };
      const near = pos.slice(0, 100).map((q, i) => i).sort((a, b) => dist(pos[a]) - dist(pos[b])).slice(0, 22).sort((a, b) => pos[a][0] - pos[b][0]);
      lineRank = new Array(100);
      near.forEach((s, r) => { lineRank[s] = r; });
      let r = 22;
      ord.forEach((s) => { if (lineRank[s] === undefined) lineRank[s] = r++; });
      stars.forEach((el, i) => {
        const q = pos[i] || [-80, -80];
        el.style.left = q[0] + 'px';
        el.style.top = q[1] + 'px';
        el.style.setProperty('--d', (rnd() * -3.4).toFixed(2) + 's');
        if (i < 100) {
          const sz = [S, S * 1.5, S * 2][Math.floor(rnd() * 3)];
          el.style.setProperty('--s', sz + 'px');
          el.style.setProperty('--grow', (10 / sz - 1).toFixed(2));
        }
      });
      items.forEach((it, i) => { it.style.visibility = vis[i]; });
      lastKey = '';
    }

    // The order stars light in: scattered, like a sky at dusk
    const rnd2 = ((s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(2026);
    const ord = Array.from({ length: 100 }, (_, i) => i);
    for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(rnd2() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const rank = new Array(101).fill(0);
    ord.forEach((s, r) => { rank[s] = r; });
    let lineRank = rank;
    let clusterRank = {};

    const spec = items.map((it) => ({ lit: +it.dataset.lit, to: +(it.dataset.litTo || it.dataset.lit), half: +(it.dataset.half || 0), one: !!it.dataset.one, line: !!it.dataset.line }));
    const rankIn = (k, s) => (k >= 0 && spec[k].line ? lineRank[s] : k >= 0 && clusterRank[k] ? clusterRank[k][s] : rank[s]);
    const step = document.getElementById('stStep');
    function level(k, s, h) {
      if (k < 0) return 0;
      const sp = spec[k];
      if (s === 100) return sp.one ? 1 : 0;
      if (sp.one) return 0;
      const n = Math.round(sp.lit + (sp.to - sp.lit) * h);
      const r = rankIn(k, s);
      if (r < n) return 1;
      if (r < n + sp.half) return 0.42;
      return 0;
    }

    // The climb is joined up, left to right, as the stars along it light
    let lastKey = '';
    function constellation(lit) {
      const key = lit.join(',');
      if (key === lastKey) return;
      lastKey = key;
      if (lit.length < 2 || !pos.length) { path.setAttribute('d', ''); return; }
      const walk = lit.slice().sort((a, b) => pos[a][0] - pos[b][0]);
      path.setAttribute('d', walk.map((s, i) => (i ? 'L' : 'M') + pos[s][0] + ' ' + pos[s][1]).join(' '));
    }

    const L = new Float32Array(101).fill(-1);
    addEventListener('resize', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    layout();

    listen(() => {
      if (root.dataset.nums !== 'stars') return;
      if (!pos.length) layout();
      const p = trackProgress(track);
      const f = clamp(0.14 + p * (N - 0.7), 0, N - 0.0001);
      const k = Math.floor(f), fr = f - k;
      const t = reduced ? 1 : sm(0, 0.22, fr);
      const h = reduced ? 1 : sm(0.2, 0.72, fr);
      const lit = [];
      for (let s = 0; s <= 100; s++) {
        const a = level(k - 1, s, 1), b = level(k, s, h);
        const ti = clamp(t * 1.6 - (rankIn(k, s) / 100) * 0.6, 0, 1);
        const l = a + (b - a) * ioe(ti);
        const el = stars[s];
        if (spec[k].line && s < 100 && l > 0.5 && lineRank[s] < 22) lit.push(s);
        if (Math.abs(L[s] - l) < 0.004) continue;
        L[s] = l;
        el.style.setProperty('--l', l.toFixed(3));
        el.classList.toggle('lit', l > 0.5);
        el.classList.toggle('half', l > 0.02 && l <= 0.5);
      }
      constellation(lit);
      svg.style.opacity = spec[k].line ? (reduced ? 1 : sm(0.1, 0.25, fr)).toFixed(3) : '0';
      items.forEach((it, i) => {
        let o = 0, y = 0;
        if (reduced) o = i === k ? 1 : 0;
        else if (i === k) o = k === 0 ? 1 : sm(0.05, 0.11, fr);
        else if (i === k - 1) o = 1 - sm(0, 0.05, fr);
        it.style.opacity = o.toFixed(3);
        it.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        it.style.transform = y ? 'translateY(' + y.toFixed(1) + 'px)' : '';
      });
      const cur = fr < 0.08 && k > 0 ? k : k + 1;
      const txt = '<b>' + cur + '</b> of ' + N;
      if (step.innerHTML !== txt) step.innerHTML = txt;
    });
  }

  const INIT = { now() {}, stars: initStars };

  const h = location.hash.slice(1);
  const first = OPTS.includes(h) ? h : 'stars';
  show(first, false);
  if (OPTS.includes(h)) setTimeout(() => show(h, true), 600);
})();
