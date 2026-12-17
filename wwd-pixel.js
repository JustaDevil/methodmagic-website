/* What we do, pixel versions (options page only). Same tabs, same copy,
   same script.js behavior; this file only adds the art:
   - 16x16 pixel sprites for the ten tab icons (drawn here into CSS masks);
   - the pixelate filter the diagrams use (wwd-pixel.css);
   - a dithered dissolve over the diagram when you switch tabs;
   - the switcher: html[data-wwd] = now | sprite | card | plaque (#color = plaque + data-wwd-tone). */
(function () {
  const root = document.documentElement;
  const tabs = document.querySelector('.wwd-tabs');
  if (!tabs) return;
  const items = [...tabs.querySelectorAll('.wwd-item')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 900px)');
  const isPixel = () => root.dataset.wwd && root.dataset.wwd !== 'now';

  // ---------- Pixel icons: one row per string, # = lit ----------
  const SPRITES = [
    [ // Product evaluation: magnifier
      '................', '................', '.....####.......', '....#....#......',
      '...#......#.....', '..#........#....', '..#........#....', '..#........#....',
      '..#........#....', '...#......#.....', '....#....##.....', '.....####.##....',
      '...........##...', '............##..', '.............#..', '................'],
    [ // Go-to-market planning: calendar
      '................', '................', '.....#....#.....', '..############..',
      '..#..#....#..#..', '..#..........#..', '..############..', '..#..........#..',
      '..#..##..##..#..', '..#..##..##..#..', '..#..........#..', '..#..##......#..',
      '..#..##......#..', '..############..', '................', '................'],
    [ // Steam page conversion: chart going up
      '................', '................', '..############..', '.#............#.',
      '.#............#.', '.#.......####.#.', '.#.........##.#.', '.#...#....#.#.#.',
      '.#..#.#..#....#.', '.#.#...##.....#.', '.#............#.', '.#............#.',
      '..############..', '................', '................', '................'],
    [ // Performance marketing: target
      '................', '................', '.....######.....', '....#......#....',
      '...#........#...', '..#...####...#..', '..#..#....#..#..', '..#..#.##.#..#..',
      '..#..#.##.#..#..', '..#..#....#..#..', '..#...####...#..', '...#........#...',
      '....#......#....', '.....######.....', '................', '................'],
    [ // Asset production: play window
      '................', '................', '................', '..############..',
      '.#............#.', '.#............#.', '.#.....#......#.', '.#.....##.....#.',
      '.#.....###....#.', '.#.....##.....#.', '.#.....#......#.', '.#............#.',
      '..############..', '................', '................', '................'],
    [ // Creator strategy: person with sound
      '................', '................', '.....###.....#..', '....#...#..#..#.',
      '....#...#..#..#.', '....#...#..#..#.', '.....###.....#..', '................',
      '....#####.......', '...#.....#......', '..#.......#.....', '..#.......#.....',
      '..#.......#.....', '................', '................', '................'],
    [ // Steam ops: checklist
      '................', '................', '................', '.....#..........',
      '..#.#...######..', '...#............', '................', '.....#..........',
      '..#.#...######..', '...#............', '................', '................',
      '..###...####....', '................', '................', '................'],
    [ // Steam intelligence: funnel
      '................', '................', '..############..', '..#..........#..',
      '...#........#...', '....#......#....', '.....#....#.....', '......#..#......',
      '......#..#......', '......#..#......', '......#..#......', '......#..#......',
      '......####......', '................', '................', '................'],
    [ // China market entrance: globe
      '................', '................', '.....######.....', '....#..##..#....',
      '...#..#..#..#...', '..#..#....#..#..', '..#..#....#..#..', '..############..',
      '..#..#....#..#..', '..#..#....#..#..', '...#..#..#..#...', '....#..##..#....',
      '.....######.....', '................', '................', '................'],
    [ // The full stack: layers
      '................', '................', '.......##.......', '.....##..##.....',
      '...##......##...', '..#..........#..', '...##......##...', '.....##..##.....',
      '..#....##....#..', '...##......##...', '.....##..##.....', '..#....##....#..',
      '...##......##...', '.....##..##.....', '.......##.......', '................']
  ];

  function spriteMask(rows) {
    const S = 8; // device pixels per art pixel, crisp at any zoom we use
    const c = document.createElement('canvas');
    c.width = c.height = 16 * S;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    rows.forEach((r, y) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(i * S, y * S, S, S); }));
    return c.toDataURL('image/png');
  }

  items.forEach((it, i) => {
    it.dataset.wpTone = i; // Color plaque: one palette color per service
    const svg = it.querySelector('.wwd-ico');
    if (!svg || !SPRITES[i]) return;
    const s = document.createElement('span');
    s.className = 'wp-ico';
    s.setAttribute('aria-hidden', 'true');
    s.style.setProperty('--m', `url("${spriteMask(SPRITES[i])}")`);
    svg.after(s);
    // an inline wrapper, so Plaque's gold marker hugs each line like the hero's key words
    const name = it.querySelector('.wwd-name');
    if (name) {
      const m = document.createElement('span');
      m.className = 'wp-mark';
      m.append(...name.childNodes);
      name.append(m);
    }
    // card numbering, like the Numbers cards (n/10)
    const copy = it.querySelector('.wwd-copy');
    if (copy) copy.dataset.n = `${i + 1}/${items.length}`;
  });

  // ---------- Pixel versions of the picture assets (assets/pixel, tools/pixel-art.py) ----------
  // wwd-pixel.css only uses them under the pixel looks; "now" keeps the originals
  const SIL = { left: [22, 25], center: [22, 28], right: [22, 24] }; // art px, drawn at 3px each
  document.querySelectorAll('.wwd-tabs .dg-sil').forEach((el) => {
    const m = (el.getAttribute('style') || '').match(/silhouette_(left|center|right)\.png/);
    if (!m) return;
    const [w, h] = SIL[m[1]];
    el.style.setProperty('--pw', w * 3 + 'px');
    el.style.setProperty('--ph', h * 3 + 'px');
    // the card keeps the same headroom over the smaller figure
    const card = el.closest('.dg-creator');
    if (card) card.style.setProperty('--wp-card-h', h * 3 + 36 + 'px');
    el.style.setProperty('--px-sil', `url('assets/pixel/silhouette-${m[1]}.png')`);
  });
  document.querySelectorAll('.wwd-tabs .dg-ico').forEach((el) => {
    const m = (el.getAttribute('style') || '').match(/icon-(swords|shield|knight)\.png/);
    if (m) el.style.setProperty('--px-ico', `url('assets/pixel/icon-${m[1]}.png')`);
  });
  const flags = [...document.querySelectorAll('.wwd-tabs .dg-flag')];
  const flagSrc = flags.map((f) => f.getAttribute('src'));
  function swapFlags() {
    flags.forEach((f, i) => {
      const px = isPixel() && /flag-china\.png$/.test(flagSrc[i]);
      f.classList.toggle('is-px', px);
      f.setAttribute('src', px ? 'assets/pixel/flag-china.png' : flagSrc[i]);
    });
  }

  // ---------- The pick hops between the creator / genre cards on its own ----------
  const HOP = 1800;
  const decks = items.map((it) => {
    const cards = [...it.querySelectorAll('.dg-cards > .dg-card')];
    const home = cards.findIndex((c) => c.classList.contains('is-pick'));
    return home < 0 ? null : { cards, home, at: home, timer: 0, wait: 0 };
  });
  function show(d, i) {
    d.at = i;
    d.cards.forEach((c, k) => c.classList.toggle('wp-on', k === i));
  }
  // tab arrows: left and right of the diagram, a second way to step through the services
  const ARROW = ['#...', '##..', '###.', '####', '###.', '##..', '#...'];
  root.style.setProperty('--wp-arrow', `url("${(() => {
    const c = document.createElement('canvas');
    c.width = 4 * 8; c.height = 7 * 8;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    ARROW.forEach((r, y) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(i * 8, y * 8, 8, 8); }));
    return c.toDataURL('image/png');
  })()}")`);
  const names = items.map((it) => (it.querySelector('.wwd-name')?.textContent || '').trim());
  items.forEach((it, i) => {
    const st = it.querySelector('.wwd-stage');
    if (!st) return;
    [['prev', -1, 'Previous'], ['next', 1, 'Next']].forEach(([k, step, label]) => {
      const to = (i + step + items.length) % items.length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `wp-arrow is-${k}`;
      b.setAttribute('aria-label', `${label} service: ${names[to]}`);
      b.addEventListener('click', () => {
        const tab = items[to].querySelector('.wwd-tab');
        if (tab) { tab.click(); tab.focus({ preventScroll: true }); }
      });
      st.append(b);
    });
  });
  function startDeck(i) {
    const d = decks[i];
    if (!d) return;
    clearTimeout(d.wait);
    clearInterval(d.timer);
    d.cards.forEach((c) => c.classList.remove('wp-on'));
    if (!isPixel()) return;
    // land on the usual pick once the cards are dealt, then hop
    d.wait = setTimeout(() => {
      show(d, d.home);
      if (!reducedMotion) d.timer = setInterval(() => show(d, (d.at + 1) % d.cards.length), HOP);
    }, 720);
  }
  function stopDeck(i) {
    const d = decks[i];
    if (!d) return;
    clearTimeout(d.wait);
    clearInterval(d.timer);
  }

  // ---------- The pixelate filter (used by wwd-pixel.css on the diagrams) ----------
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  defs.setAttribute('width', '0');
  defs.setAttribute('height', '0');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  defs.innerHTML = `
    <filter id="wpPx" x="-40" y="-40" width="520" height="420" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feMorphology in="SourceGraphic" operator="dilate" radius="0.5" result="fat"/>
      <feFlood x="1" y="1" width="1" height="1" flood-color="#fff"/>
      <feComposite width="3" height="3"/>
      <feTile result="grid"/>
      <feComposite in="fat" in2="grid" operator="in"/>
      <feMorphology operator="dilate" radius="1.5"/>
    </filter>`;
  document.body.appendChild(defs);

  // ---------- Stars for Plaque: a few hero pixels that blink in hard steps ----------
  const board = tabs.querySelector('.wwd-board');
  if (board) {
    const sky = document.createElement('span');
    sky.className = 'wp-stars';
    [[8, 14, 0], [21, 72, 1.3], [37, 30, 2.1], [63, 12, 0.6], [78, 64, 1.8], [90, 26, 2.7], [14, 86, 3.2]]
      .forEach(([l, t, d]) => {
        const i = document.createElement('i');
        i.style.cssText = `left:${l}%;top:${t}%;animation-delay:${d}s`;
        sky.appendChild(i);
      });
    board.appendChild(sky);
  }

  // ---------- Dissolve: an ordered-dither veil over the diagram while tabs switch ----------
  const veil = document.createElement('canvas');
  veil.className = 'wp-veil';
  veil.setAttribute('aria-hidden', 'true');
  tabs.appendChild(veil);
  const vx = veil.getContext('2d');
  const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38,
    60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const PX = 8;
  let raf = 0;

  function placeVeil() {
    const open = items.find((it) => it.classList.contains('is-open')) || items[0];
    const st = open.querySelector('.wwd-stage');
    if (!st) return false;
    const a = tabs.getBoundingClientRect();
    const b = st.getBoundingClientRect();
    const bl = tabs.clientLeft, bt = tabs.clientTop;
    // Card keeps the veil inside its art window
    const ins = parseFloat(getComputedStyle(tabs).getPropertyValue('--wp-veil-inset')) || 0;
    const w = b.width - ins, h = b.height - 2 * ins;
    veil.style.left = (b.left - a.left - bl + ins) + 'px';
    veil.style.top = (b.top - a.top - bt + ins) + 'px';
    veil.style.width = w + 'px';
    veil.style.height = h + 'px';
    veil.width = Math.ceil(w / PX);
    veil.height = Math.ceil(h / PX);
    return true;
  }

  function paint(level) { // level 0..64 cells lit
    const w = veil.width, h = veil.height;
    vx.clearRect(0, 0, w, h);
    vx.fillStyle = getComputedStyle(tabs).getPropertyValue('--wp-face').trim() || '#0e1017';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (BAYER[(y & 7) * 8 + (x & 7)] < level) vx.fillRect(x, y, 1, 1);
      }
    }
  }

  // cover in 150ms while the old panel leaves (script.js waits 170ms), then uncover
  function dissolve() {
    if (!isPixel() || phone.matches || reducedMotion || !placeVeil()) return;
    cancelAnimationFrame(raf);
    const t0 = performance.now();
    const IN = 150, HOLD = 40, OUT = 300, LEVELS = 16;
    const tick = (now) => {
      const t = now - t0;
      let k;
      if (t < IN) k = t / IN;
      else if (t < IN + HOLD) k = 1;
      else k = 1 - Math.min(1, (t - IN - HOLD) / OUT);
      paint(Math.round(k * LEVELS) * (64 / LEVELS));
      if (t < IN + HOLD + OUT) raf = requestAnimationFrame(tick);
      else vx.clearRect(0, 0, veil.width, veil.height);
    };
    raf = requestAnimationFrame(tick);
  }

  new MutationObserver((recs) => {
    if (recs.some((r) => r.target.classList.contains('is-leaving') && !(r.oldValue || '').includes('is-leaving'))) dissolve();
    if (recs.some((r) => r.target.classList.contains('is-open'))) flash();
    recs.forEach((r) => {
      const i = items.indexOf(r.target);
      if (i < 0) return;
      const was = (r.oldValue || '').split(' ').includes('is-open');
      const now = r.target.classList.contains('is-open');
      if (now && !was) startDeck(i);
      if (!now && was) stopDeck(i);
    });
  }).observe(tabs, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  // Card: the foil band crosses the art window once per switch
  function flash() {
    tabs.classList.remove('wp-flash');
    void tabs.offsetWidth;
    tabs.classList.add('wp-flash');
  }

  // ---------- Switcher ----------
  const links = [...document.querySelectorAll('.wp-switch a')];
  function apply() {
    const v = location.hash.slice(1);
    if (['now', 'sprite', 'card', 'plaque', 'color'].includes(v)) {
      root.dataset.wwd = v === 'color' ? 'plaque' : v;
      if (v === 'color') root.dataset.wwdTone = 'color'; else delete root.dataset.wwdTone;
    }
    swapFlags();
    const cur = root.dataset.wwdTone === 'color' ? 'color' : root.dataset.wwd;
    links.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + cur)));
    // replay the open service so its entrance plays in the new look
    const open = items.find((it) => it.classList.contains('is-open'));
    if (open) {
      open.classList.remove('is-open');
      void open.offsetWidth;
      open.classList.add('is-open');
    }
    dispatchEvent(new Event('resize'));
  }
  addEventListener('hashchange', () => {
    apply();
    const s = document.getElementById('services');
    if (s) s.scrollIntoView({ block: 'start' });
  });
  apply();
})();
