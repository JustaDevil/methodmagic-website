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
  const OPTS = ['now', 'editorial', 'pop', 'cards'];
  const LABEL = { now: 'Now', editorial: 'Editorial', pop: 'Pop', cards: 'Cards' };
  const SECTION = { now: '.nums', editorial: '.nx-ed', pop: '.nx-pop', cards: '.nx-cards' };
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
     Editorial
     ====================================================================== */
  function initEditorial() {
    const sec = document.querySelector('.nx-ed');
    const E = 'cubic-bezier(0.22, 1, 0.36, 1)';
    sec.querySelectorAll('[data-ed-lines]').forEach((el) => {
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = '<span class="ed-line" aria-hidden="true"><span>' + el.innerHTML + '</span></span>';
    });
    const blocks = [...sec.querySelectorAll('[data-ed]')];
    const strike = sec.querySelector('.ed-was path');
    const now = sec.querySelector('.ed-now');
    const corr = sec.querySelector('.ed-c');
    const pars = [...sec.querySelectorAll('[data-ed-par]')];
    if (!reduced) {
      blocks.forEach((b) => {
        b.querySelectorAll('.ed-line > span').forEach((l) => { l.style.transform = 'translateY(105%)'; });
        b.querySelectorAll('.ed-deck, .ed-folio').forEach((d) => { d.style.opacity = 0; });
        b.querySelectorAll('.ed-photo').forEach((ph) => { ph.style.clipPath = 'inset(100% 0 0 0)'; });
      });
      const io = new IntersectionObserver((en) => en.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const b = e.target;
        b.querySelectorAll('.ed-line > span').forEach((l, i) => {
          l.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 1100, delay: i * 80, easing: E, fill: 'forwards' });
        });
        b.querySelectorAll('.ed-photo').forEach((ph) => {
          ph.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1300, delay: 120, easing: E, fill: 'forwards' });
        });
        b.querySelectorAll('.ed-deck, .ed-folio').forEach((d) => {
          d.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 260, easing: E, fill: 'forwards' });
        });
      }), { rootMargin: '0px 0px -12% 0px' });
      blocks.forEach((b) => io.observe(b));
    }
    listen(() => {
      if (root.dataset.nums !== 'editorial') return;
      const H = innerHeight;
      // the editor's pen: the 2% is struck out as the line comes up the page, then 22% is written in
      const r = corr.getBoundingClientRect();
      const k = reduced ? 1 : clamp((H * 0.86 - r.top) / (H * 0.32), 0, 1);
      strike.style.setProperty('--strike', (1 - sm(0, 0.7, k)).toFixed(3));
      now.style.opacity = (0.08 + 0.92 * sm(0.55, 1, k)).toFixed(3);
      if (!reduced) pars.forEach((im) => {
        const b = im.parentNode.getBoundingClientRect();
        const c = (b.top + b.height / 2 - H / 2) / H;
        im.style.transform = 'translateY(' + (-6 + c * 10).toFixed(2) + '%)';
      });
    });
    strike.setAttribute('pathLength', '1');
  }

  /* ======================================================================
     Pop
     ====================================================================== */
  function initPop() {
    const sec = document.querySelector('.nx-pop');
    const panels = [...sec.querySelectorAll('.pop-panel')];
    const burst = sec.querySelector('.pop-burst');
    if (!reduced) {
      panels.forEach((p) => p.classList.add('pop-wait'));
      let queue = [], timer = 0;
      const flush = () => {
        const p = queue.shift();
        if (!p) { timer = 0; return; }
        const tilt = (panels.indexOf(p) % 2 ? 1 : -1) * 2.5;
        p.classList.remove('pop-wait');
        p.animate([{ transform: 'scale(1.08) rotate(' + tilt + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 360, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' });
        p.classList.add('pop-in');
        timer = setTimeout(flush, 140);
      };
      const io = new IntersectionObserver((en) => en.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        queue.push(e.target);
        if (!timer) flush();
      }), { rootMargin: '0px 0px -15% 0px' });
      panels.forEach((p) => io.observe(p));
    }
    listen(() => {
      if (root.dataset.nums !== 'pop' || reduced) return;
      const r = burst.getBoundingClientRect();
      burst.style.setProperty('--spin', (-14 + ((innerHeight - r.top) / innerHeight) * 14).toFixed(2) + 'deg');
    });
  }

  /* ======================================================================
     Cards
     ====================================================================== */
  function initCards() {
    const track = document.getElementById('cdTrack');
    const cards = [...track.querySelectorAll('.cd-card')];
    const flips = cards.map((c) => c.querySelector('.cd-flip'));
    const faces = cards.map((c) => c.querySelector('.cd-face'));
    listen(() => {
      if (root.dataset.nums !== 'cards') return;
      const p = trackProgress(track);
      // each card holds a moment at the front: ease the hand between whole positions
      const raw = clamp(p * (N - 0.2) - 0.2, 0, N - 1);
      // once the last card is up, square the deck so the hand leaves whole
      const sq = reduced ? (p > 0.95 ? 1 : 0) : sm(0.9, 0.99, p);
      const base = Math.floor(raw), fr = raw - base;
      const a = reduced ? Math.round(raw) : base + ioe(clamp((fr - 0.2) / 0.6, 0, 1));
      const phone = innerWidth < 700;
      const step = (phone ? 7 : 8) * (1 - sq);
      cards.forEach((c, i) => {
        const d = i - a, ad = Math.abs(d);
        c.style.transform = 'rotate(' + (d * step).toFixed(2) + 'deg) scale(' + (1 - Math.min(ad, 3) * 0.06 * (1 - sq)).toFixed(3) + ')';
        c.style.zIndex = String(100 - Math.round(ad * 10));
        // cards still to come are face down; each turns face up as it reaches the front
        const flip = reduced ? (d > 0.5 ? 180 : 0) : clamp(d, 0, 1) * 180;
        flips[i].style.transform = 'rotateY(' + flip.toFixed(1) + 'deg)';
        faces[i].style.filter = ad < 0.05 ? 'none' : 'brightness(' + (1 - Math.min(ad, 1.5) * 0.4).toFixed(3) + ')';
        c.classList.toggle('cd-dim', ad > 0.5);
        faces[i].style.setProperty('--sheen', (50 - d * 90).toFixed(1) + '%');
        faces[i].style.setProperty('--hue', (a * 50 + i * 30).toFixed(1) + 'deg');
      });
    });
  }

  const INIT = { now() {}, editorial: initEditorial, pop: initPop, cards: initCards };

  const h = location.hash.slice(1);
  const first = OPTS.includes(h) ? h : 'editorial';
  show(first, false);
  if (OPTS.includes(h)) setTimeout(() => show(h, true), 600);
})();
