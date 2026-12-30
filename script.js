/* METHOD//MAGIC — interactions */

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Cookie consent (Google Consent Mode v2) ---------- */
(function initCookieConsent() {
  const CONSENT_KEY = 'mm_cookie_consent';
  const banner = document.getElementById('cookieBanner');
  if (!banner) return;

  let stored = null;
  try { stored = localStorage.getItem(CONSENT_KEY); } catch (e) {}

  if (!stored) {
    document.body.classList.add('consent-open');
    requestAnimationFrame(() => banner.classList.add('is-visible'));
    /* phones and tablets: the scroll prompts lift above the open banner */
    const lift = () => document.documentElement.style.setProperty('--consent-h', banner.offsetHeight + 20 + 'px');
    lift();
    addEventListener('resize', lift);
    banner.__lift = lift;
  }

  function setConsent(state) {
    try { localStorage.setItem(CONSENT_KEY, state); } catch (e) {}
    if (window.gtag) {
      window.gtag('consent', 'update', {
        ad_storage: state,
        ad_user_data: state,
        ad_personalization: state,
        analytics_storage: state
      });
    }
    banner.classList.remove('is-visible');
    document.body.classList.remove('consent-open');
    if (banner.__lift) removeEventListener('resize', banner.__lift);
    document.documentElement.style.removeProperty('--consent-h');
    dispatchEvent(new Event('resize'));
  }

  document.getElementById('cookieAccept')?.addEventListener('click', () => setConsent('granted'));
  document.getElementById('cookieDecline')?.addEventListener('click', () => setConsent('denied'));
})();

/* ---------- Smooth scroll (Lenis) ---------- */
let lenis = null;
if (!reduced && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1 });
  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
}

/* ---------- Puff clouds (afterglow hero sky and page background) ----------
   Free-floating clouds in the hero cloud's build: round puffs painted back to
   front, each shaded as a ball lit from the upper left, one outline around the
   whole cloud. The puffs fill a silhouette of one dome and two uneven
   shoulders, and the underside is cut nearly level, so a cloud reads as one
   mass and no puff stands alone. Each spec is [center x, base y, length,
   height, extra shade] in canvas pixels, painted in order. Returns a tone index
   per pixel: 0 (light) to 7 (shadow), 8 for the outline, -1 for open sky. */
function floatingPuffs(w, h, seed, specs) {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], out = new Int8Array(w * h).fill(-1);
  specs.forEach(([cx, base, len, ht, shade = 0], n) => {
    let q = (seed * 7919 + n * 104729 + 1) >>> 0;
    const rnd = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pad = 4, x0 = Math.floor(cx - len / 2) - pad, bw = Math.ceil(len) + pad * 2, y0 = Math.floor(base - ht) - pad, bh = Math.ceil(ht) + pad * 2;
    const own = new Int8Array(bw * bh).fill(-1), wave = rnd() * 6;
    const floor = x => base - Math.max(0, Math.round((0.5 + Math.sin(x * 0.11 + wave) * 0.6 + Math.sin(x * 0.047 + wave * 2) * 0.6) * Math.max(1, ht / 32)));
    const puff = (px, py, rad, dark) => {
      for (let y = Math.ceil(py - rad); y <= py + rad; y++) for (let x = Math.ceil(px - rad); x <= px + rad; x++) {
        const bx = x - x0, by = y - y0; if (bx < 0 || by < 0 || bx >= bw || by >= bh || y > floor(x)) continue;
        const dx = (x - px) / rad, dy = (y - py) / rad, dist = Math.hypot(dx, dy); if (dist * rad > rad - 0.5) continue;
        const light = -(dy * 0.82 + dx * 0.4) * Math.min(1, 0.4 + dist), bay = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
        const low = 1 - (base - y) / ht;                                                     // the whole cloud darkens toward its underside
        own[by * bw + bx] = Math.max(0, Math.min(7, Math.round((1 - light) / 2 * 4.4 + dark + low * low * 1.7 + bay * 0.9)));
      }
    };
    // silhouette: the dome sits off center, one shoulder higher than the other
    const flip = rnd() < 0.5 ? -1 : 1, lumps = [[flip * (0.08 + rnd() * 0.2), 0.5 + rnd() * 0.1, 1], [flip * -0.52, 0.48, 0.5 + rnd() * 0.2], [flip * 0.62, 0.38, 0.3 + rnd() * 0.16]];
    const height = u => lumps.reduce((m, [c, s, k]) => Math.max(m, k * Math.sqrt(Math.max(0, 1 - ((u - c) / s) ** 2))), 0) * ht;
    const R = Math.max(5, ht * 0.32), rows = Math.max(2, Math.round((ht - R) / (R * 0.8)));
    for (let k = rows; k >= 0; k--) {                                                        // back and top first, the underside last
      const v = k / rows * (ht - R), xs = [], need = k ? v + R * 0.62 : R * 1.15;            // the ends stay blunt: no thin tails
      for (let x = -len / 2; x <= len / 2; x++) if (height(x / (len / 2)) >= need) xs.push(x);
      if (!xs.length) continue;
      const tip = R * 0.72, a = k ? xs[0] : Math.max(xs[0], tip - len / 2), b = k ? xs[xs.length - 1] : Math.min(xs[xs.length - 1], len / 2 - tip);
      const count = Math.max(1, Math.round((b - a) / (R * 0.95))), order = [...Array(count + 1).keys()].sort((m, o) => Math.abs(o - count / 2) - Math.abs(m - count / 2));
      for (const m of order) {                                                               // outer puffs first, so their neighbors overlap them
        const end = !m || m === count, x = a + (b - a) * m / count + (end ? 0 : (rnd() - 0.5) * R * 0.4), top = height(x / (len / 2));
        if (top < v + R * 0.5) continue;                                                     // the dip between dome and shoulder
        const shadeK = shade + (1 - k / rows) * 0.5 - 0.2;
        if (!k && end) { puff(cx + x, base - tip * 0.96, tip, shadeK); continue; }           // a round end, down to the base
        const rad = Math.max(4, Math.min(R * (0.95 + rnd() * 0.33), (top - v) * 1.05));
        puff(cx + x, base - Math.max(rad * 0.7, Math.min(v + R * 0.35, top - rad)), rad, shadeK);
      }
    }
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const x = x0 + bx, y = y0 + by, v = own[by * bw + bx]; if (v < 0 || x < 0 || y < 0 || x >= w || y >= h) continue;
      const open = (a, b) => a < 0 || b < 0 || a >= bw || b >= bh || own[b * bw + a] < 0;
      out[y * w + x] = open(bx - 1, by) || open(bx + 1, by) || open(bx, by - 1) || open(bx, by + 1) ? 8 : v;
    }
  });
  return out;
}

/* ---------- Dawn, as 16-bit pixel art ----------
   Drawn at low resolution on a canvas and scaled up with crisp pixels. As the
   page scrolls the palette steps from faint to full dawn, the stars fade and the
   sun climbs over the mountains. Colours are snapped to 15-bit (SNES) values,
   the sky is banded with 4x4 Bayer dither, and the skyline is seeded, so it is
   the same on every visit. Redraws only when the dawn moves a step (1/32). */
(function initPixelDawn() {
  const canvas = document.getElementById('skyPixels');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const hero = document.querySelector('.hero');
  const FOOTER = 140;                 // CSS px: the horizon sits one footer-height up
  const STEPS = 32;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const stops = list => list.map(([u, c]) => [u, hex(c)]);
  /* Looks (html[data-bg]): "now" is the v1 blue dawn. "ember" and "ink" are
     drawn from the hero's Dawn cloud: its warm cream-to-rust cloud tones light
     the horizon, the sun, the ridges and the clouds; clouds are shaded pixel
     puffs with the hero's rust outline; the stars blink like the hero's.
     ember: the hero's warm dark sky carries on down the page.
     ink: the sky is the site's neutral ink, only the horizon is warm.
     Everything above u = 0.88 stays deep enough for --ink-2 body text to keep at
     least 4.8:1 at every scroll position; the warm light is packed into the last
     few bands above the mountains. */
  const LOOKS = {
    now: {
      early: [[0, '#0b0d17'], [0.3, '#0d1229'], [0.6, '#101a3d'], [0.8, '#16234c'], [0.88, '#1e2c55'],
        [0.94, '#3a3d58'], [0.975, '#5f4c48'], [1, '#7c5a3a']],
      full: [[0, '#0c0f1e'], [0.2, '#0f1630'], [0.4, '#131f45'], [0.6, '#182a58'], [0.75, '#1d3262'],
        [0.86, '#24396a'], [0.91, '#4a4a6a'], [0.95, '#a0745a'], [0.98, '#d8964f'], [1, '#e3a552']],
      star: [210, 220, 240], sunCore: [[246, 196, 120], [255, 236, 190]], sunRim: [[214, 140, 80], [244, 178, 98]],
      far: [[22, 27, 54], [48, 46, 78]], farRim: [226, 156, 96], near: [15, 17, 25], nearRim: [196, 128, 80]
    },
    ember: {
      early: [[0, '#0e0707'], [0.3, '#110808'], [0.6, '#150a09'], [0.8, '#1a0c0a'], [0.88, '#1f0e0b'],
        [0.94, '#2f130d'], [0.975, '#5f282a'], [1, '#8a3b37']],
      full: [[0, '#0e0707'], [0.3, '#130908'], [0.55, '#180b09'], [0.72, '#1d0d0a'], [0.82, '#230f0b'],
        [0.88, '#2f130d'], [0.92, '#5f282a'], [0.955, '#b65444'], [0.98, '#f79a62'], [1, '#ffc183']],
      far: [[34, 16, 14], [72, 30, 30]], near: [16, 8, 8]
    },
    ink: {
      early: [[0, '#07080b'], [0.3, '#0b0c11'], [0.6, '#0e0f14'], [0.8, '#111318'], [0.88, '#14161c'],
        [0.94, '#2a1c1c'], [0.975, '#5f282a'], [1, '#8a3b37']],
      full: [[0, '#0b0c12'], [0.3, '#0e0f14'], [0.55, '#111318'], [0.72, '#14161c'], [0.82, '#181a21'],
        [0.88, '#2a1f22'], [0.92, '#5f282a'], [0.955, '#b65444'], [0.98, '#f79a62'], [1, '#ffc183']],
      far: [[24, 20, 24], [60, 34, 36]], near: [10, 10, 13]
    }
  };
  // the hero cloud's tones, light to dark, and its outline
  const TONES = ['#fff5e0', '#ffdfb0', '#ffc183', '#f79a62', '#dc744f', '#b65444', '#8a3b37', '#5f282a'].map(hex);
  const OUT = hex('#8f3a2a');
  /* Three scenes with no sun at all, same warm dark sky and hero tones:
     clouds: above a sea of the hero's pixel cumulus, which rises as you scroll;
     stars: a night of blinking stars where constellations (a sword, a gamepad,
     the // mark) join up as you scroll; sparks: embers drifting up from a low
     warm glow (CSS pixels, .sky-sparks). */
  Object.assign(LOOKS, {
    clouds: {
      scene: 'clouds',
      early: [[0, '#0e0707'], [0.4, '#110808'], [0.7, '#160a09'], [0.85, '#1d0d0a'], [1, '#2f130d']],
      full: [[0, '#0e0707'], [0.4, '#130908'], [0.65, '#1a0c0a'], [0.8, '#2a120c'], [0.9, '#4a2018'], [1, '#6e2f26']]
    },
    stars: {
      scene: 'stars',
      early: [[0, '#0b0606'], [0.5, '#0e0707'], [0.85, '#130908'], [1, '#1a0c0a']],
      full: [[0, '#0e0707'], [0.5, '#110808'], [0.85, '#180b09'], [1, '#230f0b']]
    },
    sparks: {
      scene: 'sparks',
      early: [[0, '#0e0707'], [0.6, '#110808'], [0.85, '#1a0c0a'], [0.95, '#2a110c'], [1, '#3a170f']],
      full: [[0, '#0e0707'], [0.5, '#130908'], [0.75, '#1d0d0a'], [0.88, '#36150e'], [0.95, '#5f282a'], [1, '#8a3b37']]
    }
  });
  /* Two whimsical scenes: sprites drawn by an image model (assets/bg/sprites,
     cut from a sheet and re-pixelated with one dark outline), set in a sky,
     a pastel cloud sea and hills drawn here. Same scroll logic as the dawn:
     the night lifts toward a pink first light, the stars fade, and
     balloons: hot-air balloons rise out of the cloud sea and a blimp crosses;
     village: the hills and a mushroom village rise into view, fireflies come out. */
  const WHIM_EARLY = [[0, '#0d1030'], [0.5, '#141a42'], [0.8, '#1f2152'], [0.92, '#2e2660'], [1, '#3e2c66']];
  const WHIM_FULL = [[0, '#111640'], [0.45, '#1a1f4e'], [0.7, '#2a2660'], [0.84, '#4a3170'], [0.92, '#7a4580'], [0.97, '#c06a8a'], [1, '#f0a090']];
  Object.assign(LOOKS, {
    balloons: { scene: 'balloons', early: WHIM_EARLY, full: WHIM_FULL },
    village: { scene: 'village', early: WHIM_EARLY, full: WHIM_FULL }
  });
  /* day: the blue-sky hero carried on down the page. Its white pixel clouds
     (same tones and outline) drift up past the edges as you scroll, faster the
     nearer they are, and a bank of them rises along the bottom; the blue
     brightens toward midday. Kept deep enough at text height for --ink-2. */
  const DAY_TONES = ['#ffffff', '#f4f8ff', '#e2ecfb', '#cbdcf4', '#b0c8ec', '#93b1e0', '#7898cf', '#5e7fbb'].map(hex), DAY_OUT = hex('#4a6aa8');
  const SUN = ['#fffdf2', '#fff4c8', '#ffe596', '#ffc95a'].map(hex), SUN_HALO = hex('#fff0b8'), RIM = hex('#ffd36a'), SKY_LIFT = hex('#5c9fe6');
  Object.assign(LOOKS, {
    day: { scene: 'day',
      early: [[0, '#0f2459'], [0.5, '#143270'], [0.8, '#1a4085'], [0.92, '#22509a'], [1, '#3a72c4']],
      full: [[0, '#12296a'], [0.5, '#183a80'], [0.8, '#204b98'], [0.92, '#2c60b4'], [1, '#539ce6']] }
  });
  /* backlight: the hero's cloud with the light moved behind it. Near-black
     banks of the same round puffs rise past as you scroll; all you see is the
     thin lit rim on whichever puffs face the light, and the light itself stays
     hidden, travelling behind the banks. Follows the hero: warm at dusk, blue
     with the blue-sky hero. */
  const BACK = {
    dusk: { sky: [[0, '#070404'], [0.5, '#0c0606'], [1, '#160a09']], far: '#180b0a', near: '#070405', star: '#ffc183',
      rim: ['#ffdfb0', '#ffc183', '#f79a62', '#dc744f', '#a3493a', '#6e2f2b', '#43201d', '#2a1413'],
      glow: ['#1f0d0b', '#2f130d', '#481c16', '#652720', '#823525'] },
    blue: { sky: [[0, '#03060f'], [0.5, '#060c1c'], [1, '#0a142c']], far: '#0a1530', near: '#03060e', star: '#b0c8ec',
      rim: ['#f4f8ff', '#cbdcf4', '#93b1e0', '#5b8ad6', '#386ab8', '#254a88', '#182f5a', '#0f1f3e'],
      glow: ['#0c1a38', '#10244c', '#163468', '#1b4088', '#2150a4'] }
  };
  for (const k in BACK) for (const n of ['far', 'near', 'star']) BACK[k][n] = hex(BACK[k][n]);
  for (const k in BACK) for (const n of ['rim', 'glow']) BACK[k][n] = BACK[k][n].map(hex);
  Object.assign(LOOKS, { backlight: { scene: 'backlight', early: BACK.dusk.sky, full: BACK.dusk.sky } });
  /* twilight: the page side of the twilight hero. One giant low sun crosses
     behind the page while the sky warms from indigo to rose, thin streaks drift
     over it and three cloud banks climb in front. Mid-tone, not dark: every
     flat color stays at or under a relative luminance of 0.19, so white text
     keeps about 4.5:1 anywhere; only the one-pixel rims and the sun's edge go brighter. */
  const TW = {
    disc: ['#cc4f4c', '#cd4958', '#c64466', '#b84279', '#a2458b'].map(hex), ring: hex('#ea8a78'), streak: hex('#a2529c'),
    rim: [['#eda093', '#d983a4', '#bd6cae'], ['#c676b8', '#b065b2', '#9d5aae'], ['#9159a8', '#8450a2', '#784a9e']].map(b => b.map(hex)),
    banks: [['#a9559f', '#954d9f', '#80469d', '#6d4099'], ['#8f4a9f', '#79429b', '#643b95', '#53358e'], ['#6f3f99', '#5a3791', '#483087', '#392a7b']].map(b => b.map(hex))
  };
  Object.assign(LOOKS, { twilight: { scene: 'twilight',
    early: [[0, '#2a2772'], [0.4, '#40368a'], [0.75, '#61439d'], [1, '#84499f']],
    full: [[0, '#34307f'], [0.35, '#553d9a'], [0.62, '#7c479e'], [0.82, '#9c4c98'], [1, '#b04f88']] } });
  /* afterglow: no sun, only its light going. The sky changes color down the page:
     indigo with orange clouds in the hero cloud's build, blue, turquoise, pale
     yellow, then gold over a bank of the same clouds. The steps are tied to the
     sections (see glowAt): by the time Why us comes in, the whole screen is
     light, and the text that sits on the sky turns dark (styles.css). */
  const GLOW = [
    [0, '#1e1a55', '#2f2a72', '#3f4a98'], [0.2, '#231f60', '#34408c', '#3567ac'], [0.34, '#2a3580', '#2f62ac', '#3c9cc8'],
    [0.5, '#2c7fbe', '#45b4d4', '#7be0de'], [0.62, '#58c6dc', '#8deae2', '#d8f7c8'], [0.7, '#86e4e2', '#c3f3cf', '#f3f6ae'],
    [0.86, '#c2f0cf', '#f4f0a0', '#fbd262'], [1, '#f6ee9c', '#fbd05a', '#f39a35']
  ].map(([t, ...c]) => [t, ...c.map(hex)]);
  // the hero cloud's own tones, then its outline
  const EMBER = ['#ffeab0', '#ffd07a', '#ffb050', '#f78c3a', '#dc6a38', '#b04c42', '#7f3b54', '#57305f', '#3d1f4c'].map(hex);
  // the same tones once the sky behind them has turned turquoise: cream and peach
  const PALE = ['#fffdf2', '#fff4d6', '#ffe8bd', '#ffd8a4', '#fcc295', '#eda68f', '#cf8c95', '#a97a9c', '#6a5488'].map(hex);
  Object.assign(LOOKS, { afterglow: { scene: 'afterglow', early: LOOKS.ink.early, full: LOOKS.ink.full } });
  const PASTEL = ['#fff4f0', '#ffd9e4', '#f7b8d2', '#e39cc6', '#c487c8', '#9b74b8', '#715d9e', '#4e4782'].map(hex), PLUM = hex('#3a2f66');
  const SPRITES = ['balloon-1', 'balloon-2', 'balloon-3', 'balloon-4', 'balloon-5', 'balloon-6', 'blimp', 'kite-1', 'kite-2',
    'mush-red', 'mush-mint', 'mush-lilac', 'windmill', 'tree-pink', 'tree-mint', 'lamp', 'hobbit', 'fence'];
  const spr = {};
  let spritesAsked = false;
  function loadSprites() {   // read each sprite's pixels once, so draw() can layer them with the rest
    if (spritesAsked) return;
    spritesAsked = true;
    for (const n of SPRITES) {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        spr[n] = { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data };
        drawn = -1; update();
      };
      im.src = 'assets/bg/sprites/' + n + '.png';
    }
  }
  for (const k of ['clouds', 'stars', 'sparks', 'balloons', 'village', 'day', 'backlight', 'twilight', 'afterglow']) Object.assign(LOOKS[k], { far: [[0, 0, 0], [0, 0, 0]], near: [0, 0, 0] });
  for (const k of ['ember', 'ink', 'clouds', 'stars', 'sparks', 'balloons', 'village', 'day', 'backlight', 'twilight', 'afterglow']) Object.assign(LOOKS[k], {
    star: [255, 223, 176], sunCore: [TONES[1], TONES[0]], sunRim: [TONES[4], TONES[3]],
    farRim: TONES[3], nearRim: TONES[5], hero: true
  });
  let L, EARLY, FULL;
  const setLook = () => {
    L = LOOKS[document.documentElement.dataset.bg] || LOOKS.now;
    if (L.scene === 'backlight') L.early = L.full = BACK[document.documentElement.dataset.heroSky === 'blue' ? 'blue' : 'dusk'].sky;
    EARLY = stops(L.early); FULL = stops(L.full);
  };
  setLook();
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const snap = c => L.hero ? c.map(v => Math.round(v)) : c.map(v => Math.max(0, Math.min(248, Math.round(v / 8) * 8)));
  const at = (list, u) => {
    for (let i = 1; i < list.length; i++) {
      if (u <= list[i][0]) {
        const [u0, c0] = list[i - 1], [u1, c1] = list[i];
        return mix(c0, c1, (u - u0) / (u1 - u0));
      }
    }
    return list[list.length - 1][1];
  };
  const skyAt = (u, p) => mix(at(EARLY, u), at(FULL, u), p);
  const clamp01 = v => Math.max(0, Math.min(1, v));

  function seeded(seed) {
    let s = seed >>> 0;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  }
  function ridge(n, seed, rough) {      // midpoint displacement, normalised to 0..1
    const rnd = seeded(seed);
    let size = 1; while (size < n) size *= 2;
    const a = new Float32Array(size + 1);
    a[0] = rnd(); a[size] = rnd();
    for (let step = size, amp = 0.6; step > 1; step /= 2, amp *= rough) {
      for (let i = step / 2; i < size; i += step) a[i] = (a[i - step / 2] + a[i + step / 2]) / 2 + (rnd() - 0.5) * amp;
    }
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); }
    return Array.from({ length: n }, (_, i) => (a[i] - lo) / (hi - lo || 1));
  }

  /* hero looks: the brighter stars blink as CSS pixels over the canvas, in the
     hero's hard steps (its .hq-twinkle rules), and fade out as the dawn comes */
  const tw = document.createElement('div');
  tw.className = 'hq-twinkle sky-twinkle';
  canvas.after(tw);

  const sparks = document.createElement('div');
  sparks.className = 'sky-sparks';
  tw.after(sparks);
  const flies = document.createElement('div');
  flies.className = 'sky-flies';
  sparks.after(flies);

  let S, W, H, hz, sunX, far, near, stars, clouds, puffClouds, sea, figures, hillFar, hillNear, banks, drift, drawn = -1;

  function layout() {
    S = innerWidth < 700 ? 3 : 4;
    W = Math.ceil(innerWidth / S);
    H = Math.ceil(innerHeight / S);
    hz = Math.round((innerHeight - FOOTER) / S);
    canvas.width = W; canvas.height = H;
    canvas.style.width = W * S + 'px';
    canvas.style.height = H * S + 'px';
    sunX = Math.round(W * (W < 180 ? 0.62 : 0.66));
    const valley = x => 1 - 0.65 * Math.exp(-(((x - sunX) / (W * 0.1)) ** 2));   // a gap for the sun
    far = ridge(W, 1127, 0.56).map((v, x) => Math.round((5 + v * 24) * valley(x)) + 2);
    near = ridge(W, 2026, 0.62).map(v => Math.round(1 + v * 6));
    const rnd = seeded(77);
    const night = L.scene === 'stars';
    stars = Array.from({ length: Math.round(W * H / (night ? 1100 : 1500)) }, () => [Math.floor(rnd() * W), Math.floor(rnd() * hz * (night ? 0.97 : 0.5)), rnd()]);
    // clouds: a row of half-puffs sitting on one flat base (x, base row as a fraction of the horizon, size)
    clouds = [[0.86, 0.34, 1], [0.08, 0.58, 0.8], [0.9, 0.74, 0.6]].map(([cx, u, k]) => {
      const crnd = seeded(Math.round(cx * 1000 + u * 100));
      const len = Math.round((W < 180 ? 26 : 44) * k), n = 7, puffs = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), r = Math.max(2, Math.round((1.5 + Math.sin(t * Math.PI) * 3.5 + crnd() * 2) * k));
        puffs.push([Math.round(W * cx - len / 2 + t * len), r]);
      }
      return { base: Math.round(hz * u), puffs };
    });
    // hero looks: small cumulus in the hero's build (round puffs on a flat base),
    // far away at the page's edges: [x, base row as a fraction of the horizon, size]
    const narrow = W < 180;
    puffClouds = (narrow ? [[0.9, 0.3, 0.6], [0.06, 0.62, 0.5], [0.94, 0.8, 0.45]]
      : [[0.9, 0.3, 1], [0.07, 0.56, 0.8], [0.93, 0.76, 0.62]]).map(([cx, u, k], j) => {
      const r = seeded(401 + j * 37), n = narrow ? 4 : 6, len = Math.round((narrow ? 30 : 64) * k), puffs = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), rad = Math.max(4, Math.round((4 + Math.sin(t * Math.PI) * 7 + r() * 2.5) * k));
        puffs.push([Math.round(W * cx - len / 2 + t * len), rad]);
      }
      return { base: Math.round(hz * u), puffs };
    });
    // the stars that blink: positions are fixed per layout
    const S2 = S, lit = stars.filter(([, , b]) => b > 0.55);
    const tr = seeded(17);
    tw.innerHTML = lit.map(([x, y, b]) => {
      const dur = (2.6 + tr() * 3.4).toFixed(2), del = (-tr() * 6).toFixed(2);
      const v = Math.round(110 + b * 145), col = 'rgb(' + v + ',' + Math.round(v * 0.9) + ',' + Math.round(v * 0.72) + ')';
      return '<i' + (b > 0.9 ? ' class="hq-glint"' : '') + ' style="left:' + x * S2 + 'px;top:' + y * S2 + 'px;--s:' + S2 + 'px;--c:' + col + ';--d:' + dur + 's;--dl:' + del + 's"></i>';
    }).join('');
    sea = L.scene === 'clouds' || L.scene === 'day' ? cloudSea(31) : null;
    figures = L.scene === 'stars' ? constellations() : null;
    sparks.innerHTML = L.scene === 'sparks' ? emberField() : '';
    flies.innerHTML = L.scene === 'village' ? fireflies() : '';
    if (L.scene === 'balloons' || L.scene === 'village') loadSprites();
    banks = L.scene === 'backlight' ? cloudBanks(BANKS) : L.scene === 'twilight' ? cloudBanks([[0.92, 0.67], [1.02, 0.76], [1.14, 0.86]]) : null;
    if (L.scene === 'afterglow') {   // thick overhead, thinning out further down: a near layer and a slower, deeper one
      const small = W < 180, wide = small ? 1.7 : 1, tall = small ? 0.5 : 1;
      const lay = (hgt, seed, shade, list) => ({ h: Math.round(H * hgt), tone: floatingPuffs(W, Math.round(H * hgt), seed, list.map(([x, y, len, ht]) => [W * x, H * y, W * len * wide, Math.min(H * ht * tall, W * len * wide * 0.5), shade])) });
      drift = [
        lay(1.75, 3, 1.3, [[0.6, 0.24, 0.26, 0.15], [0.3, 0.5, 0.2, 0.13], [0.68, 0.74, 0.22, 0.14], [0.31, 1.02, 0.18, 0.12], [0.7, 1.3, 0.16, 0.11], [0.38, 1.6, 0.15, 0.1]]),
        lay(2.3, 8, 0, [[0.08, 0.34, 0.4, 0.27], [0.92, 0.56, 0.44, 0.31], [0.35, 0.86, 0.27, 0.18], [0.02, 1.14, 0.34, 0.24], [0.84, 1.32, 0.32, 0.21], [0.5, 1.6, 0.22, 0.15], [0.96, 1.86, 0.26, 0.18], [0.14, 2.0, 0.2, 0.14], [0.7, 2.24, 0.17, 0.12]])
      ];
      // and the bank the page ends on, built like the hero's: a low row that heaps up on the right, clear of the copy
      const r = seeded(31), u = small ? 0.72 : 1, bank = [];
      for (let k = 0; k < 8; k++) for (let x = -10 + k * 7 % 20; x < W + 16;) {
        const rad = Math.round((12 + r() * 11) * u * (k ? 1.2 : 1)), heap = Math.sin(clamp01((x / W - 0.77 + k * 0.02) / 0.2) * Math.PI / 2);
        bank.push([x, Math.round((k * 15 - heap * (small ? 8 : Math.max(0, 46 - k * 4)) + r() * 5) * u) + rad, rad, Math.min(2.2, 0.7 + k * 0.5)]);
        x += Math.round(rad * 1.2);
      }
      drift.bank = bankOf(bank);
    }
    if (L.scene === 'balloons') sea = cloudSea(77);
    if (L.scene === 'village') { hillFar = ridge(W, 3001, 0.55); hillNear = ridge(W, 3002, 0.42); }
    drawn = -1;
  }

  const bay4 = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

  /* clouds: one wide bank in the hero's build (towers behind, rows of round
     puffs in front, each shaded as a ball lit from the upper left, one rust
     outline), drawn once per layout as tone indexes; draw() lifts it with the
     scroll and sinks it into the sky */
  function cloudSea(seed) {
    const h = Math.round(H * 0.5), tone = new Int8Array(W * h).fill(-1), r = seeded(seed), unit = W < 180 ? 0.62 : 1;
    const puff = (cx, cy, rad, dark) => {
      for (let y = Math.max(0, cy - rad); y < Math.min(h, cy + rad + 1); y++) {
        for (let x = Math.max(0, cx - rad); x < Math.min(W, cx + rad + 1); x++) {
          const dx = (x - cx) / rad, dy = (y - cy) / rad, dist = Math.hypot(dx, dy);
          if (dist * rad > rad - 0.5) continue;
          const light = -(dy * 0.82 + dx * 0.4) * Math.min(1, 0.4 + dist);
          tone[y * W + x] = Math.max(0, Math.min(7, Math.round((1 - light) / 2 * 5 + dark + (bay4(x, y) - 0.5) * 0.9)));
        }
      }
    };
    const base = Math.round(20 * unit);
    for (let x = -10; x < W + 20;) {                       // towers, behind
      const rad = Math.round((9 + r() * 11) * unit);
      if (r() < 0.75) puff(x, base + Math.round(rad * 0.6) - Math.round((2 + r() * 8) * unit), rad, 0.2);
      x += Math.round((rad * 1.5 + 6 + r() * 16) * unit);
    }
    for (let k = 0, y = base + Math.round(12 * unit); y < h + 20; k++, y += Math.round(14 * unit)) {   // rows, front-most last
      for (let x = (k % 2 ? 8 : -4); x < W + 20;) {
        const rad = Math.round((11 + r() * 9) * unit * (k ? 1.2 : 1));
        puff(x, y + Math.round(r() * 4), rad, Math.min(2.4, 0.6 + k * 0.6));
        x += Math.round(rad * 1.25);
      }
    }
    const out = new Uint8Array(W * h);                    // the outline: top and sides of the silhouette
    for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (tone[i] < 0) continue;
      const solid = (xx, yy) => yy >= 0 && (xx < 0 || xx >= W || yy >= h || tone[yy * W + xx] >= 0);
      if (!solid(x, y - 1) || !solid(x - 1, y) || !solid(x + 1, y)) out[i] = 1;
    }
    return { h, tone, out };
  }

  /* stars: three figures in the hero's gold, on a coarse grid (x, y as
     fractions of the screen), whose segments join one by one as you scroll */
  function constellations() {
    const narrow = W < 180;
    const shapes = [
      { at: narrow ? [0.06, 0.08] : [0.04, 0.12], k: narrow ? 0.9 : 1,   // a sword, point up
        pts: [[6, 0], [6, 14], [2, 14], [10, 14], [6, 14], [6, 19]] },
      { at: narrow ? [0.62, 0.36] : [0.83, 0.3], k: narrow ? 0.8 : 1,     // the // mark
        pts: [[4, 0], [0, 12], null, [10, 0], [6, 12]] },
      { at: narrow ? [0.08, 0.62] : [0.06, 0.6], k: narrow ? 0.8 : 1,     // a gamepad
        pts: [[2, 3], [5, 0], [17, 0], [20, 3], [22, 10], [18, 11], [15, 7], [7, 7], [4, 11], [0, 10], [2, 3]] }
    ];
    const cell = narrow ? 3 : 4;
    return shapes.map(({ at, k, pts }) => {
      const ox = Math.round(W * at[0]), oy = Math.round(hz * at[1]), segs = [], nodes = [];
      let prev = null;
      for (const q of pts) {
        if (!q) { prev = null; continue; }
        const n = [ox + Math.round(q[0] * cell * k), oy + Math.round(q[1] * cell * k)];
        if (!nodes.some((m) => m[0] === n[0] && m[1] === n[1])) nodes.push(n);
        if (prev) segs.push([prev, n]);
        prev = n;
      }
      return { segs, nodes };
    });
  }

  /* sparks: embers in the hero's warm tones that rise from the bottom of the
     screen in hard steps and wink out, one CSS pixel each (compositor only) */
  function emberField() {
    const r = seeded(5), n = W < 180 ? 18 : 36, col = ['#ffdfb0', '#ffc183', '#f79a62', '#dc744f', '#ffd24a'];
    let html = '';
    for (let i = 0; i < n; i++) {
      const x = Math.round(r() * W) * S, rise = Math.round((0.35 + r() * 0.4) * innerHeight / S) * S;
      const dur = (7 + r() * 9).toFixed(1), del = (-r() * 16).toFixed(1), drift = Math.round((r() - 0.5) * 10) * S;
      const sz = r() < 0.2 ? S * 2 : S, steps = Math.round(rise / S / 2);
      html += '<i style="left:' + x + 'px;--s:' + sz + 'px;--c:' + col[Math.floor(r() * col.length)] + ';--rise:-' + rise + 'px;--dx:' + drift + 'px;--d:' + dur + 's;--dl:' + del + 's;--n:' + steps + '"></i>';
    }
    return html;
  }

  /* village: fireflies, CSS pixels that wander in small stepped loops and blink */
  function fireflies() {
    const r = seeded(9), n = W < 180 ? 12 : 26;
    let html = '';
    for (let i = 0; i < n; i++) {
      const x = Math.round(r() * W) * S, y = Math.round((0.55 + r() * 0.35) * H) * S;
      html += '<i style="left:' + x + 'px;top:' + y + 'px;--s:' + S + 'px;--dx:' + Math.round((r() - 0.5) * 12) * S + 'px;--dy:' + Math.round(-r() * 8) * S +
        'px;--d:' + (3 + r() * 4).toFixed(1) + 's;--dl:' + (-r() * 7).toFixed(1) + 's"></i>';
    }
    return html;
  }

  // a sprite into the frame at whole art pixels, optionally sunk into the sky behind it
  function blit(put, d, n, x0, y0, rowSky, sink = 0) {
    const s = spr[n]; if (!s) return;
    x0 = Math.round(x0); y0 = Math.round(y0);
    for (let y = 0; y < s.h; y++) {
      const yy = y0 + y; if (yy < 0 || yy >= H) continue;
      const sky = rowSky[Math.min(rowSky.length - 1, yy)][0];
      for (let x = 0; x < s.w; x++) {
        const i = (y * s.w + x) * 4; if (s.d[i + 3] < 128) continue;
        const c = [s.d[i], s.d[i + 1], s.d[i + 2]];
        put(x0 + x, yy, sink ? mix(c, sky, sink).map(Math.round) : c);
      }
    }
  }

  function drawWhimsy(p, put, d, rowSky) {
    const narrow = W < 180;
    if (L.scene === 'balloons') {
      const seaTop = hz - (narrow ? 20 : 26), span = hz * 0.85;
      // balloons: each rises out of the cloud sea at its own pace as you scroll
      const fleet = narrow
        ? [[0.06, 0.1, 0.25], [0.55, -0.05, 0.85], [0.3, 0.3, 0.6], [0.78, 0.0, 0.5]]
        : [[0.05, 0.1, 0.55], [0.2, -0.05, 0.8], [0.36, 0.25, 0.45], [0.62, 0.0, 0.65], [0.79, 0.15, 0.75], [0.92, -0.1, 0.5]];
      fleet.forEach(([fx, ph, sp], i) => {
        const n = 'balloon-' + ((i % 6) + 1), s = spr[n]; if (!s) return;
        const y = seaTop + 6 - (ph + p * sp) * span;   // x, head start, climb
        blit(put, d, n, W * fx, y, rowSky, 0.18 + (i % 3) * 0.1);
      });
      // the blimp crosses once over the whole page; kites tug at the edges
      if (spr.blimp) blit(put, d, 'blimp', -spr.blimp.w + p * (W + spr.blimp.w), H * (narrow ? 0.3 : 0.26), rowSky, 0.3);
      if (!narrow) {
        blit(put, d, 'kite-1', W * 0.12, H * (0.58 - p * 0.1), rowSky, 0.3);
        blit(put, d, 'kite-2', W * 0.84, H * (0.5 - p * 0.08), rowSky, 0.3);
      }
      // the pastel cloud sea in front, in the hero cloud's build
      for (let y = 0; y < sea.h; y++) {
        const sy = seaTop + y; if (sy >= H) break;
        const sky = rowSky[Math.min(rowSky.length - 1, sy)][0];
        for (let x = 0; x < W; x++) {
          const i = y * W + x, t = sea.tone[i]; if (t < 0) continue;
          put(x, sy, mix(sea.out[i] ? PLUM : PASTEL[t], sky, 0.22 + y / sea.h * 0.3).map(Math.round));
        }
      }
    } else {
      // hills rise into view as you scroll: far ones slowly, near ones with the village faster
      const farOff = Math.round((1 - p) * 18), nearOff = Math.round((1 - p) * 40);
      const farCol = mix(hex('#302c6c'), hex('#503c80'), p).map(Math.round), farRim = hex('#7a5a9a');
      const nearCol = hex('#1d3b45'), nearRim = hex('#3f7a5e'), nearLit = hex('#5fa06a');
      const nearTop = (x) => hz - 8 - Math.round(hillNear[x] * 12) + nearOff;
      for (let x = 0; x < W; x++) {
        const ft = hz - 18 - Math.round(hillFar[x] * 26) + farOff;
        for (let y = Math.max(0, ft); y < H; y++) put(x, y, y === ft ? farRim : farCol);
      }
      const spots = narrow
        ? [['tree-mint', 0.0], ['mush-red', 0.16], ['lamp', 0.42], ['hobbit', 0.5], ['windmill', 0.78]]
        : [['tree-pink', 0.02], ['mush-red', 0.09], ['fence', 0.17], ['lamp', 0.24], ['mush-mint', 0.29], ['tree-mint', 0.38], ['hobbit', 0.47],
           ['lamp', 0.6], ['mush-lilac', 0.66], ['tree-pink', 0.75], ['windmill', 0.83], ['tree-mint', 0.94]];
      for (const [n, fx] of spots) {
        const s = spr[n]; if (!s) continue;
        const x = Math.round(W * fx), base = Math.min(...Array.from({ length: s.w }, (_, k) => nearTop(Math.min(W - 1, x + k))));
        blit(put, d, n, x, base - s.h + 3, rowSky, 0.12);
      }
      for (let x = 0; x < W; x++) {
        const nt = nearTop(x);
        for (let y = Math.max(0, nt); y < H; y++) put(x, y, y === nt ? nearLit : y === nt + 1 ? nearRim : nearCol);
      }
    }
  }

  /* backlight: five banks, back to front. Each keeps, per pixel, which way the
     puff's surface faces and how far it is from that puff's edge, so draw() can
     relight them as the light moves. from/to: where its crest sits at the start
     and the end of the page, in screen heights; nearer banks climb faster, and
     two or three crests are on screen at a time. */
  const BANKS = [[0.6, -0.5], [0.86, -0.3], [1.2, 0], [1.6, 0.2], [2.1, 0.72]];
  function cloudBanks(specs) {
    const small = W < 180, unit = small ? 0.62 : 1;
    return specs.map(([from, to], k) => {
      const r = seeded(900 + k * 53), h = Math.round(110 * unit), n = W * h;
      const nx = new Float32Array(n), ny = new Float32Array(n), rim = new Float32Array(n).fill(-1), crest = new Uint8Array(n);
      const puff = (cx, cy, rad) => {
        for (let y = Math.max(0, cy - rad); y < Math.min(h, cy + rad + 1); y++) {
          for (let x = Math.max(0, cx - rad); x < Math.min(W, cx + rad + 1); x++) {
            const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy);
            if (dist > rad - 0.5) continue;
            const i = y * W + x;
            nx[i] = dx / rad; ny[i] = dy / rad; rim[i] = rad - 0.5 - dist;
          }
        }
      };
      // a swell, so each bank has high and low ground, never the same twice
      const ph = r() * 6.28, swell = x => (Math.sin(x / W * (small ? 4 : 6.5) + ph) * 0.6 + Math.sin(x / W * 13 + ph * 2.3) * 0.4) * 14 * unit;
      const base = Math.round(46 * unit);
      for (let x = -14; x < W + 24;) {                      // the crest: big and small puffs, as in the hero
        const rad = Math.round((r() < 0.45 ? 9 + r() * 6 : 18 + r() * 11) * unit);
        puff(x + Math.round(rad * 0.4), Math.round(base + swell(x) + rad * 0.45 + r() * 4), rad);
        x += Math.round(rad * (1.0 + r() * 0.3));
      }
      for (let x = -20; x < W + 30;) {                      // a few folds in front of it
        const rad = Math.round((20 + r() * 12) * unit);
        if (r() < 0.6) puff(x, Math.round(base + swell(x) + rad + 10 * unit), rad);
        x += Math.round(rad * (1.2 + r() * 0.9));
      }
      // crest: the bank's own outline (nothing of it above, within a few pixels); then solid below
      const line = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        let y = 0; while (y < h && rim[y * W + x] < 0) y++;
        line[x] = y;
        for (let q = y; q < Math.min(h, y + 9); q++) crest[q * W + x] = 1;
        for (; y < h; y++) if (rim[y * W + x] < 0) rim[y * W + x] = 99;
      }
      // the crest line smoothed, for the light to follow
      const half = Math.round(24 * unit), ground = Array.from(line, (_, x) => {
        let sum = 0, c = 0;
        for (let q = Math.max(0, x - half); q <= Math.min(W - 1, x + half); q++) { sum += line[q]; c++; }
        return sum / c - base;
      });
      return { h, base, nx, ny, rim, crest, ground, from, to };
    });
  }
  const along = (keys, p) => {      // eased path through [p, value] keys
    for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
      const [a, va] = keys[i - 1], [b, vb] = keys[i], t = (p - a) / (b - a);
      return va + (vb - va) * t * t * (3 - 2 * t);
    }
    return keys[keys.length - 1][1];
  };
  // a bank of puffs ([x, y, radius, shade], y from its middle crest down), filled to the bottom of the screen
  function bankOf(puffs) {
    const top = 60, h = top + H, tone = new Int8Array(W * h).fill(-1);
    for (const [cx, cy, rad, dark] of puffs) for (let y = Math.max(0, top + cy - rad); y <= Math.min(h - 1, top + cy + rad); y++) for (let x = Math.max(0, cx - rad); x <= Math.min(W - 1, cx + rad); x++) {
      const dx = (x - cx) / rad, dy = (y - top - cy) / rad, dist = Math.hypot(dx, dy); if (dist * rad > rad - 0.5) continue;
      const light = -(dy * 0.82 + dx * 0.4) * Math.min(1, 0.4 + dist);
      tone[y * W + x] = Math.max(0, Math.min(7, Math.round((1 - light) / 2 * 5 + dark + (bay4(x, y) - 0.5) * 0.9)));
    }
    for (let x = 0; x < W; x++) {   // solid under the last row, one outline along the crest
      let y = 0; while (y < h && tone[y * W + x] < 0) y++;
      for (let yy = y; yy < h; yy++) if (tone[yy * W + x] < 0) tone[yy * W + x] = 6;
    }
    const src = tone.slice();
    for (let y = 1; y < h; y++) for (let x = 0; x < W; x++) if (src[y * W + x] >= 0 && (src[(y - 1) * W + x] < 0 || (x && src[y * W + x - 1] < 0) || (x < W - 1 && src[y * W + x + 1] < 0))) tone[y * W + x] = 8;
    return { h, top, tone };
  }

  // where the page is in the color sequence, 0..1, keyed to the sections
  function glowAt() {
    if (reduced) return 0.74;   // one still, light sky: every section reads on it
    const top = id => { const e = document.getElementById(id); return e ? e.getBoundingClientRect().top + scrollY : 0; }, vh = innerHeight;
    const end = document.documentElement.scrollHeight - vh;
    const keys = [[hero ? hero.offsetHeight * 0.5 : 0, 0], [top('services') - vh * 0.6, 0.32], [top('work') - vh * 0.6, 0.52], [top('why') - vh, 0.7], [top('clients') - vh * 0.5, 0.86], [end, 1]];
    for (let i = 1; i < keys.length; i++) if (scrollY <= keys[i][0]) return clamp01(keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * Math.max(0, scrollY - keys[i - 1][0]) / Math.max(1, keys[i][0] - keys[i - 1][0]));
    return 1;
  }
  function drawAfterglow(t, put) {
    let i = 1; while (i < GLOW.length - 1 && t > GLOW[i][0]) i++;
    const A = GLOW[i - 1], B = GLOW[i], f = clamp01((t - A[0]) / (B[0] - A[0])), top = mix(A[1], B[1], f), mid = mix(A[2], B[2], f), low = mix(A[3], B[3], f);
    const NB = 16, bands = [];
    const colorAt = u => u < 0.5 ? mix(top, mid, u * 2) : mix(mid, low, u * 2 - 1);
    for (let k = 0; k <= NB; k++) bands.push(colorAt(Math.min(1, (k + 0.5) / NB)).map(Math.round));
    for (let y = 0; y < H; y++) {
      const v = y / H * NB, k = Math.min(NB, Math.floor(v)), e = (v - k - 0.55) / 0.45;
      for (let x = 0; x < W; x++) put(x, y, bands[Math.min(NB, e > bay4(x, y) ? k + 1 : k)]);
    }
    // the clouds, carried up and off by about two thirds of the way; the far layer slower and deeper in tone
    const paint = (layer, off, ramp) => {
      for (let y = Math.max(0, -off); y < H && y + off < layer.h; y++) for (let x = 0; x < W; x++) {
        const n = layer.tone[(y + off) * W + x]; if (n >= 0) put(x, y, ramp[n]);
      }
    };
    const gone = t / 0.68, pale = clamp01((t - 0.3) / 0.26), ramp = EMBER.map((c, k) => mix(c, PALE[k], pale).map(Math.round));
    paint(drift[0], Math.round(gone * drift[0].h), ramp);
    paint(drift[1], Math.round(gone * drift[1].h), ramp);
    // the bank comes up with the last stretch of the page, a little slower than the page itself
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    if (!reduced) paint(drift.bank, Math.round(-H * 0.71 - left / S * 0.85) + drift.bank.top, EMBER);
  }

  function drawTwilight(p, put, rowSky) {
    const small = W < 180, R = Math.round(small ? W * 0.36 : Math.min(W * 0.18, H * 0.32));
    const cx = Math.round(W * along([[0, 0.76], [0.5, 0.24], [1, 0.5]], p)), cy = Math.round(H * along([[0, 0.66], [0.5, 0.52], [1, 0.52]], p));
    for (const [x, y, b] of stars) if (y < H * 0.36) put(x, y, mix(rowSky[y][0], [255, 225, 214], (0.2 + b * 0.5) * (1 - p)).map(Math.round));   // gone by the end, like the hero's
    // the sun: flat bands from coral to rose, dithered where they meet, one lit edge
    const N = TW.disc.length;
    for (let y = Math.max(0, cy - R + 1); y <= Math.min(H - 1, cy + R - 1); y++) {
      const half = Math.sqrt(Math.max(0, R * R - R - (y - cy) ** 2)), t = (y - cy + R) / (2 * R) * N;
      for (let x = Math.max(0, Math.ceil(cx - half)); x <= Math.min(W - 1, cx + half); x++) {
        const edge = R - Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) < 1.5;
        const f = t - Math.floor(t), k = Math.floor(t) + (f > 0.55 && (f - 0.55) / 0.45 > bay4(x, y) ? 1 : 0);
        put(x, y, edge && y < cy + R * 0.3 ? TW.ring : TW.disc[Math.min(N - 1, k)]);
      }
    }
    // streaks: long flat clouds across the sun, sliding sideways at their own pace
    [[-0.52, 1.5, 0.5, 2], [-0.18, 1.1, -0.8, 3], [0.12, 1.9, 0.9, 2], [0.4, 1.3, -0.5, 3]].forEach(([u, len, drift, th], j) => {
      const y0 = Math.round(cy + u * R), mid = cx + (drift * (p - 0.5) + (j % 2 ? 0.45 : -0.4)) * R, half = len * R / 2;
      for (let q = 0; q < th; q++) {
        const cut = [0.72, 1, 0.5][q] * half, off = q === 2 ? half * 0.2 : 0;
        for (let x = Math.round(mid - cut + off); x < mid + cut + off; x++) if (y0 + q >= 0 && y0 + q < H) put(x, y0 + q, TW.streak);
      }
    });
    // the banks, each shaded as the hero's puffs, lit from the sun, deeper the nearer they are
    banks.forEach((b, k) => {
      const crest = Math.round(H * (b.from + (b.to - b.from) * p)), top = crest - b.base, C = TW.banks[k], n = C.length;
      for (let sy = Math.max(0, top); sy < H; sy++) for (let x = 0; x < W; x++) {
        const y = sy - top; if (y >= b.h) { put(x, sy, C[n - 1]); continue; }
        const i = y * W + x, e = b.rim[i]; if (e < 0) continue;
        if (e >= 99) { put(x, sy, C[n - 1]); continue; }
        const dx = cx - x, dy = cy - sy, d = Math.sqrt(dx * dx + dy * dy) || 1, near = clamp01(1.25 - d / (R * 2.6));
        const face = (b.nx[i] * dx + b.ny[i] * dy) / d * 0.5 - b.ny[i] * 0.6;
        if (e < 1 && b.crest[i] && b.ny[i] < 0.1) {
          const t = (1 - near * clamp01(face * 1.4)) * 4 + (bay4(x, sy) - 0.5) * 0.8;
          if (t < 2.6) { put(x, sy, TW.rim[k][Math.max(0, Math.min(2, Math.round(t)))]); continue; }
        }
        const sink = Math.max(0, y - b.base) / (b.h - b.base) * 1.6;
        put(x, sy, C[Math.max(0, Math.min(n - 1, Math.round((1 - face) / 2 * 3.4 - 0.5 + sink + (bay4(x, sy) - 0.5) * 0.9)))]);
      }
    });
  }

  function drawBacklight(p, put, rowSky) {
    const C = BACK[document.documentElement.dataset.heroSky === 'blue' ? 'blue' : 'dusk'], small = W < 180;
    const tops = banks.map(b => Math.round(H * (b.from + (b.to - b.from) * p)));
    /* the light hides behind one bank at a time (z), and as that bank climbs off
       it sinks past it to the next crest, so it keeps low on the screen */
    const z = along([[0, 1], [0.3, 1], [0.4, 2], [0.62, 2], [0.72, 3], [0.84, 3], [0.94, 4], [1, 4]], p), zi = Math.min(banks.length - 1, Math.floor(z)), zf = z - zi;
    const lx = W * along([[0, 0.78], [0.36, 0.16], [0.7, 0.9], [0.84, 0.86], [1, 0.5]], p);
    const crestAt = k => { const j = Math.min(banks.length - 1, k); return tops[j] + banks[j].ground[Math.max(0, Math.min(W - 1, Math.round(lx)))]; };
    const ly = crestAt(zi) + (crestAt(zi + 1) - crestAt(zi)) * zf - (small ? 1 : 2);
    const reach = small ? H * 0.34 : W * 0.34;
    // the glow, in flat dithered steps: only on what is behind the light
    const glow = (x, y, k0) => {
      const dx = x - lx, dy = (y - ly) * 1.45, dd = dx * dx + dy * dy; if (dd >= reach * reach) return null;
      const t = 1 - Math.sqrt(dd) / reach;
      const k = Math.min(5, Math.floor(t * t * 6.2 * k0 + bay4(x, y) * 0.9 - 0.45));
      return k > 0 ? C.glow[k - 1] : null;
    };
    for (const [x, y, b] of stars) put(x, y, mix(rowSky[y][0], C.star, 0.12 + b * 0.4).map(Math.round));
    for (let y = Math.max(0, Math.floor(ly - reach)); y < H; y++) for (let x = 0; x < W; x++) { const g = glow(x, y, 1); if (g) put(x, y, g); }
    banks.forEach((b, k) => {
      const top = tops[k] - b.base;
      if (top >= H || (k < zi && tops[k + 1] < -b.base)) return;
      const behind = clamp01(z - k);      // 1: the light is in front of this bank, 0: this bank hides it
      const body = mix(C.near, C.far, clamp01(1 - tops[k] / (H * 0.8))).map(Math.round);   // higher = farther = a touch of haze
      // stop where the next bank is solid and covers this one
      const end = k + 1 < banks.length ? Math.min(H, tops[k + 1] - b.base + b.h) : H;
      for (let sy = Math.max(0, top); sy < end; sy++) for (let x = 0; x < W; x++) {
        const i = Math.min(b.h - 1, sy - top) * W + x, inside = sy - top < b.h, e = inside ? b.rim[i] : 99;
        if (e < 0) continue;
        let c = (behind > 0 && glow(x, sy, behind)) || body;
        if (e < 5 && behind < 1) {
          const dx = lx - x, dy = ly - sy, d = Math.sqrt(dx * dx + dy * dy) || 1, fall = 1 - d / (reach * 1.75);
          if (fall > 0) {
            const face = (b.nx[i] * dx + b.ny[i] * dy) / d * 0.8 - b.ny[i] * 0.5;   // toward the light, plus a lift for upward edges
            // the outline carries the light; folds inside the bank only catch a little, close by
            const lit = Math.max(clamp01(face * 1.3), b.crest[i] ? 0.45 * fall : 0);   // no gap on the puff right over the light
            const v = Math.min(1, fall * 1.2) * lit * (e < 1 ? 1 : 0.6 - e * 0.11) * (b.crest[i] ? 1 : 0.42 * fall) * (1 - behind);
            const t = (1 - v) * C.rim.length + (bay4(x, sy) - 0.5) * 0.9;
            if (t < C.rim.length - 0.7) c = C.rim[Math.max(0, Math.round(t))];
          }
        }
        put(x, sy, c);
      }
    });
  }

  function drawScene(p, put, rowSky) {
    if (L.scene === 'clouds') {
      // the bank's top climbs from 86% of the screen to 70% as you scroll, sunk into the sky
      const top = Math.round(H * (0.86 - p * 0.16)), sink = 0.74 - p * 0.16;
      for (let y = 0; y < sea.h; y++) {
        const sy = top + y; if (sy < 0 || sy >= H) continue;
        const sky = rowSky[Math.min(rowSky.length - 1, sy)] ? rowSky[Math.min(rowSky.length - 1, sy)][0] : rowSky[rowSky.length - 1][0];
        for (let x = 0; x < W; x++) {
          const i = y * W + x, t = sea.tone[i];
          if (t < 0) continue;
          put(x, sy, snap(mix(sea.out[i] ? OUT : TONES[t], sky, Math.min(0.9, sink + y / sea.h * 0.3))));
        }
      }
      // below the bank: its shadowed underside down to the bottom of the screen
      for (let sy = top + sea.h; sy < H; sy++) for (let x = 0; x < W; x++) put(x, sy, snap(mix(TONES[7], rowSky[rowSky.length - 1][0], 0.85)));
    } else if (L.scene === 'day') {
      /* the sun comes up from behind the bottom bank as you scroll, faster than
         the bank climbs, off to the right of the text column. Its light: a
         stepped halo that warms the sky around it, short pixel rays, and gold
         rims on the cloud edges that face it. vis = how far it is out. */
      const top = Math.round(H * (0.88 - p * 0.14)), narrowS = W < 180;
      const R = narrowS ? 7 : 10, sx = Math.round(W * (narrowS ? 0.78 : 0.86));
      const q = clamp01((p - 0.08) / 0.8), rise = q * q * (3 - 2 * q), sy0 = top + R + 4;
      const scy = Math.round(sy0 - rise * (sy0 - H * (narrowS ? 0.64 : 0.6)));
      const vis = clamp01((top + R * 0.4 - scy) / (R * 2.2));
      const lightAt = (x, y) => clamp01(1 - Math.hypot(x - sx, (y - scy) * 1.15) / (R * (narrowS ? 6 : 9))) * (0.25 + 0.75 * vis);
      // halo: four stepped rings, dithered at their seams
      const HR = R * (narrowS ? 5 : 7);
      for (let y = Math.max(0, scy - HR); y < Math.min(H, scy + HR); y++) {
        for (let x = Math.max(0, sx - HR); x < Math.min(W, sx + HR); x++) {
          const t = 1 - Math.hypot(x - sx, y - scy) / HR; if (t <= 0) continue;
          const k = Math.floor(t * 4 + bay4(x, y) - 0.5); if (k <= 0) continue;
          const kk = Math.min(4, k);   // outer rings brighten the blue, inner ones warm toward the sun
          put(x, y, mix(rowSky[Math.min(rowSky.length - 1, y)][0], kk > 2 ? SUN_HALO : SKY_LIFT, (kk > 2 ? kk * 0.06 : kk * 0.14) * (0.35 + 0.65 * vis)).map(Math.round));
        }
      }
      // rays: twelve, long and short in turn, turning slowly with the scroll
      if (vis > 0.05) for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6 + p * 0.5, len = R * (k % 2 ? 1.7 : 2.9) * (0.4 + 0.6 * vis);
        for (let r = R + 3; r < R + 3 + len; r++) {
          const x = Math.round(sx + Math.cos(a) * r), y = Math.round(scy + Math.sin(a) * r);
          const f = (r - R - 3) / len;
          if (y < 0 || y >= H || (f > 0.5 && ((x + y) & 1))) continue;   // solid, then dotted toward the tip
          put(x, y, mix(rowSky[Math.min(rowSky.length - 1, y)][0], SUN_HALO, 0.5 * vis * (1 - f * 0.7)).map(Math.round));
        }
      }
      // the disc, shaded like a hero puff (lit from the upper left), one gold rim
      for (let y = scy - R - 1; y <= scy + R + 1; y++) for (let x = sx - R - 1; x <= sx + R + 1; x++) {
        const dd = Math.hypot(x - sx, y - scy); if (dd > R + 0.4) continue;
        if (dd > R - 0.6) { put(x, y, SUN[3]); continue; }
        const light = -((y - scy) * 0.82 + (x - sx) * 0.4) / R;
        put(x, y, SUN[Math.max(0, Math.min(2, Math.round((1 - light) / 2 * 2.4 + (bay4(x, y) - 0.5) * 0.9)))]);
      }
      // a cloud pixel near the sun warms; its outline turns to a gold rim on the sun's side
      const lit = (c, x, y, edge) => {
        const l = lightAt(x, y); if (l <= 0) return c;
        if (edge) return mix(c, (y <= scy + R) ? RIM : SUN_HALO, Math.min(1, l * 1.6));
        return mix(c, SUN_HALO, l * 0.45);
      };
      // edge clouds in the hero's build, rising past as you scroll (nearer ones faster)
      puffClouds.forEach((c, j) => {
        const dy = -Math.round(p * hz * (0.35 + j * 0.2)) + Math.round(hz * 0.15 * j), mask = new Map();
        for (const [px, r] of c.puffs) {
          const cyp = c.base + dy - Math.round(r * 0.35);
          for (let y = cyp - r; y <= Math.min(c.base + dy, cyp + r); y++) {
            for (let x = px - r; x <= px + r; x++) {
              const ddx = (x - px) / r, ddy = (y - cyp) / r, dist = Math.hypot(ddx, ddy);
              if (dist * r > r - 0.5) continue;
              const light = -(ddy * 0.82 + ddx * 0.4) * Math.min(1, 0.4 + dist);
              mask.set(x + ',' + y, Math.max(0, Math.min(7, Math.round((1 - light) / 2 * 5 + (c.base + dy - y < 2 ? 1.5 : 0.4) + (bay4(x, y) - 0.5) * 0.9))));
            }
          }
        }
        for (const [key, ti] of mask) {
          const [x, y] = key.split(',').map(Number);
          if (y < 0 || y >= H) continue;
          const edge = !mask.has(x + ',' + (y - 1)) || !mask.has((x - 1) + ',' + y) || !mask.has((x + 1) + ',' + y);
          put(x, y, lit(mix(edge ? DAY_OUT : DAY_TONES[ti], rowSky[Math.min(rowSky.length - 1, y)][0], 0.35), x, y, edge).map(Math.round));
        }
      });
      // the bank along the bottom: climbs from 88% of the screen to 74%, in front of the sun
      for (let y = 0; y < sea.h; y++) {
        const sy = top + y; if (sy >= H) break;
        const sky = rowSky[Math.min(rowSky.length - 1, sy)][0];
        for (let x = 0; x < W; x++) {
          const i = y * W + x, t = sea.tone[i]; if (t < 0) continue;
          put(x, sy, lit(mix(sea.out[i] ? DAY_OUT : DAY_TONES[t], sky, Math.min(0.6, 0.12 + y / sea.h * 0.4)), x, sy, sea.out[i]).map(Math.round));
        }
      }
      for (let sy = top + sea.h; sy < H; sy++) for (let x = 0; x < W; x++) put(x, sy, mix(DAY_TONES[6], rowSky[rowSky.length - 1][0], 0.5).map(Math.round));
    } else if (L.scene === 'stars') {
      // segments appear one at a time through the scroll, dotted, then the stars at the joints
      const total = figures.reduce((a, f) => a + f.segs.length, 0);
      let shown = Math.round(clamp01(p * 1.25) * total);
      const line = [120, 86, 40], star = [255, 210, 74];
      for (const f of figures) {
        const lit = new Set();
        for (const [a, b] of f.segs) {
          if (shown-- <= 0) break;
          const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
          for (let j = 1; j < n; j++) {
            if (j % 2) continue;
            const x = Math.round(a[0] + (b[0] - a[0]) * j / n), y = Math.round(a[1] + (b[1] - a[1]) * j / n);
            if (y >= 0 && y < rowSky.length) put(x, y, snap(mix(rowSky[y][0], line, 0.55)));
          }
          lit.add(a.join()); lit.add(b.join());
        }
        for (const nd of f.nodes) {
          const on = lit.has(nd.join()), [x, y] = nd;
          if (y < 1 || y >= rowSky.length - 1) continue;
          const c = snap(mix(rowSky[y][0], star, on ? 0.8 : 0.3));
          put(x, y, c);
          if (on) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, snap(mix(rowSky[y][0], star, 0.28)));
        }
      }
      // the floor: a dark line of hills along the bottom, no sun
      for (let x = 0; x < W; x++) for (let y = hz - near[x]; y < H; y++) put(x, y, [12, 6, 6]);
    } else if (L.scene === 'sparks') {
      // a low warm glow, dithered between four levels so it fades into the sky with no hard band
      const glowTop = Math.round(H - H * (0.2 + p * 0.1));
      for (let y = glowTop; y < H; y++) {
        const sky = rowSky[Math.min(rowSky.length - 1, y)][0], t = ((y - glowTop) / (H - glowTop)) ** 1.3;
        const lv = [null, mix(TONES[7], sky, 0.7), mix(TONES[6], sky, 0.62), mix(TONES[5], sky, 0.58)].map((c) => c && snap(c));
        for (let x = 0; x < W; x++) {
          const k = Math.max(0, Math.min(3, Math.floor(t * 3.4 + bay4(x, y) - 0.2)));
          if (k) put(x, y, lv[k]);
        }
      }
    }
  }

  function draw(p) {
    const img = ctx.createImageData(W, H), d = img.data;
    const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

    // sky: bands that get narrower toward the horizon, dithered where they meet
    const NB = 18, bands = [];
    for (let k = 0; k <= NB; k++) bands.push(snap(skyAt(Math.min(1, ((k + 0.5) / NB) ** (1 / 1.5)), p)));
    const rowSky = [];
    const skyRows = L.scene ? H : hz;
    for (let y = 0; y < skyRows; y++) {
      const t = Math.min(1, y / hz) ** 1.5 * NB, k = Math.min(NB, Math.floor(t)), edge = (t - k - 0.78) / 0.22;   // dither only the seam
      rowSky.push([bands[k], bands[Math.min(NB, k + 1)], edge]);
      for (let x = 0; x < W; x++) put(x, y, edge > bayer(x, y) ? bands[Math.min(NB, k + 1)] : bands[k]);
    }

    // stars, gone by mid-dawn (hero looks: the dim ones here, the bright ones blink in .sky-twinkle)
    const starFade = L.scene === 'day' || L.scene === 'backlight' || L.scene === 'twilight' || L.scene === 'afterglow' ? 0 : L.scene === 'stars' ? 1 :  L.scene === 'clouds' ? 1 - p * 0.5 : L.scene === 'sparks' ? 0.6 : clamp01(1 - p / 0.55);
    tw.style.opacity = L.hero ? starFade.toFixed(2) : 0;
    if (starFade > 0) {
      for (const [x, y, b] of stars) {
        if (L.hero && b > 0.55) continue;
        const base = rowSky[y][0];
        put(x, y, snap(mix(base, L.star, starFade * (0.25 + 0.45 * b))));
      }
    }

    if (L.scene === 'balloons' || L.scene === 'village') { drawWhimsy(p, put, d, rowSky); ctx.putImageData(img, 0, 0); flies.style.opacity = (0.3 + p * 0.7).toFixed(2); return; }
    if (L.scene === 'afterglow') { drawAfterglow(p, put); ctx.putImageData(img, 0, 0); return; }
    if (L.scene === 'twilight') { drawTwilight(p, put, rowSky); ctx.putImageData(img, 0, 0); return; }
    if (L.scene === 'backlight') { drawBacklight(p, put, rowSky); ctx.putImageData(img, 0, 0); return; }
    if (L.scene) { drawScene(p, put, rowSky); ctx.putImageData(img, 0, 0); return; }

    // sun: rises from below the horizon into the gap in the mountains
    const R = W < 180 ? 7 : 9;
    const cy = Math.round(hz + R + 1 - p * (R + 15));
    const core = snap(mix(L.sunCore[0], L.sunCore[1], p)), rim = snap(mix(L.sunRim[0], L.sunRim[1], p));
    for (let y = cy - R - 3; y <= cy + R + 3; y++) {
      if (y < 0 || y >= hz) continue;
      for (let x = sunX - R - 3; x <= sunX + R + 3; x++) {
        const dd = Math.hypot(x - sunX, y - cy);
        if (L.hero) {   // shaded like a hero puff: lit from the upper left, dithered where tones meet
          if (dd > R + 0.4) { if (dd <= R + 2.6 && p > 0.15 && ((x + y) & 1) === 0) put(x, y, snap(mix(rowSky[y][0], rim, 0.45))); continue; }
          if (dd > R - 0.6) { put(x, y, rim); continue; }
          const light = -((y - cy) * 0.82 + (x - sunX) * 0.4) / R;
          const t = (1 - light) / 2 * 2.4 + (bayer(x, y) - 0.5) * 0.9 - p * 0.6;
          put(x, y, TONES[Math.max(0, Math.min(3, Math.round(t)))]);
        } else if (dd <= R - 1.2) put(x, y, core);
        else if (dd <= R + 0.4) put(x, y, rim);
        else if (dd <= R + 2.6 && p > 0.15 && ((x + y) & 1) === 0) put(x, y, snap(mix(rowSky[y][0], rim, 0.45)));
      }
    }

    if (L.hero) {
      /* puffy clouds in the hero's build: round puffs, each shaded as a ball
         lit from the upper left in the hero's tones (dithered where they meet),
         one rust outline on top and at the sides. Far away, so the tones are
         sunk into the sky at night and lift toward the hero's as the sun rises. */
      const sink = 0.8 - p * 0.3;
      for (const c of puffClouds) {
        const mask = new Map();   // x,y -> tone index, so the outline can be found after
        for (const [px, r] of c.puffs) {
          const cyp = c.base - Math.round(r * 0.35);
          for (let y = cyp - r; y <= Math.min(c.base, cyp + r); y++) {
            for (let x = px - r; x <= px + r; x++) {
              const dx = (x - px) / r, dy = (y - cyp) / r, dist = Math.hypot(dx, dy);
              if (dist * r > r - 0.5) continue;
              const light = -(dy * 0.82 + dx * 0.4) * Math.min(1, 0.4 + dist);
              const fromBase = c.base - y;
              const t = (1 - light) / 2 * 5 + (fromBase < 2 ? 1.5 : 0.6) + (bayer(x, y) - 0.5) * 0.9;
              mask.set(x + ',' + y, Math.max(0, Math.min(TONES.length - 1, Math.round(t))));
            }
          }
        }
        for (const [key, ti] of mask) {
          const [x, y] = key.split(',').map(Number);
          if (y < 0 || y >= hz) continue;
          const edge = !mask.has(x + ',' + (y - 1)) || !mask.has((x - 1) + ',' + y) || !mask.has((x + 1) + ',' + y);
          put(x, y, snap(mix(edge ? OUT : TONES[ti], rowSky[y][0], sink)));
        }
      }
    } else {
      // puffy clouds: cool on top, lit warm from underneath as the sun comes up
      const cBody = snap(mix([22, 29, 58], [46, 56, 100], p)), cMid = snap(mix([30, 36, 66], [84, 74, 100], p)),
        cLit = snap(mix([44, 44, 72], [176, 128, 96], p));
      for (const c of clouds) {
        const top = Math.min(...c.puffs.map(([, r]) => c.base - r));
        for (let y = top; y <= c.base; y++) {
          const fromBase = c.base - y, col = fromBase === 0 ? cLit : fromBase === 1 ? cMid : cBody;
          for (const [px, r] of c.puffs) {
            for (let x = px - r * 2; x <= px + r * 2; x++) {
              if (((x - px) / 2) ** 2 + (y - c.base) ** 2 <= r * r + r) put(x, y, col);   // half-puffs, twice as wide as tall
            }
          }
        }
      }
    }

    // far range (backlit, a warm rim near the sun), then near hills down to the shore
    const shore = hz + 2;
    const farCol = snap(mix(L.far[0], L.far[1], p)), nearCol = L.near;
    for (let x = 0; x < W; x++) {
      const light = p * clamp01(1 - Math.abs(x - sunX) / (W * 0.38));
      const top = hz - far[x];
      for (let y = top; y < hz; y++) put(x, y, y === top ? snap(mix(farCol, L.farRim, light * 0.7)) : farCol);
      const ntop = hz - near[x];
      for (let y = ntop; y <= shore; y++) put(x, y, y === ntop ? snap(mix(nearCol, L.nearRim, light * 0.55)) : nearCol);
    }

    // still lake: mirror everything above the shore, darker, with rippled rows
    for (let y = shore + 1; y < H; y++) {
      const k = y - shore, src = shore - Math.round(k * 1.3);
      const dim = (k % 3 === 2 ? 0.32 : 0.46) * (1 - Math.min(0.5, k / (H - shore) * 0.6));
      const shift = (k % 2) ? Math.round(Math.sin(k * 1.9) * 1.5) : 0;
      for (let x = 0; x < W; x++) {
        let c = nearCol;
        if (src >= 0) {
          const sx = Math.max(0, Math.min(W - 1, x + shift)), i = (src * W + sx) * 4;
          c = snap(mix(nearCol, [d[i], d[i + 1], d[i + 2]], dim / 0.46 * 0.5));
        }
        put(x, y, c);
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const progress = () => {
    if (reduced) return 0.5;
    const start = hero ? hero.offsetHeight * 0.5 : 0;
    const end = document.documentElement.scrollHeight - innerHeight;
    return end > start ? clamp01((scrollY - start) / (end - start)) : 0;
  };
  let frame = 0;
  const update = () => {
    frame = 0;
    if (L.scene === 'afterglow') { const k = Math.round(scrollY / S); if (k !== drawn) { drawn = k; draw(glowAt()); } return; }
    const steps = L.scene === 'backlight' || L.scene === 'twilight' ? 320 : L.scene === 'balloons' || L.scene === 'village' ? 120 : STEPS, q = Math.round(progress() * steps) / steps * STEPS;
    if (q !== drawn) { drawn = q; draw(q / STEPS); }
  };
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { layout(); update(); }, 120); });
  addEventListener('bgchange', () => { setLook(); layout(); update(); });   // the preview's look switcher
  addEventListener('herochange', () => { if (L.scene === 'backlight') { setLook(); drawn = -1; update(); } });
  if (!reduced) {
    addEventListener('scroll', onScroll, { passive: true });
    if (lenis) lenis.on('scroll', onScroll);
  }
  layout();
  update();
})();

/* ---------- Seamless marquee (fills any viewport, constant speed) ---------- */
(function initMarquee() {
  const track = document.getElementById('marqueeTrack');
  if (!track) return;
  /* Source of truth lives in the HTML (#marqueeText) so the copy is crawlable
     without JS; this only formats it for the scrolling strip. */
  const seed = document.getElementById('marqueeText');
  const phrases = ((seed && seed.textContent) || '').split('//').map((t) => t.trim()).filter(Boolean);
  if (!phrases.length) return;
  const SPEED = 50; /* px per second */

  function unit() {
    const frag = document.createDocumentFragment();
    phrases.forEach((text) => {
      const item = document.createElement('span');
      item.className = 'mq-item';
      item.textContent = text;
      const sep = document.createElement('span');
      sep.className = 'mq-sep';
      sep.textContent = '//';
      frag.append(item, sep);
    });
    return frag;
  }

  function build() {
    track.innerHTML = '';
    const group = document.createElement('div');
    group.className = 'mq-group';
    track.appendChild(group);
    do {
      group.appendChild(unit());
    } while (group.offsetWidth < innerWidth + 120 && group.children.length < 120);
    const groupWidth = group.offsetWidth;
    track.appendChild(group.cloneNode(true)); /* identical second half → seamless -50% loop */
    track.style.setProperty('--mq-dur', (groupWidth / SPEED).toFixed(1) + 's');
  }

  build();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
})();

/* ---------- Hero: studio questions ----------
   The questions studios always have (#hqSource, the crawlable copy) float up
   out of a cloud, hang for a few seconds and sink back, endlessly. No answers:
   the copy carries the one statement, that we have them.
   "cloud": a 16-bit dusk drawn once per resize on two low-res canvases (sky
   behind the bubbles, cloud bank in front of them, so each bubble rises out of
   the cloud), at first light: the sun stays behind the cloud bank, and the
   page's own dawn below carries on the sunrise. Only transforms/opacity animate; new
   questions stop while the hero is off screen. */
(function initHeroQuestions() {
  const root = document.querySelector('.hq');
  const src = document.getElementById('hqSource');
  if (!root || !src) return;
  const questions = [...src.querySelectorAll('li')].map((li) => li.innerHTML.trim());   // our own markup: <b> marks the key words
  const layer = root.querySelector('.hq-bubbles');
  const sky = root.querySelector('.hq-sky');
  const cloud = root.querySelector('.hq-cloud');
  const logo = root.querySelector('.hq-logo-img');
  const down = root.querySelector('.hq-down');
  if (down) {
    /* the scroll pill steps aside once the visitor starts scrolling; stacked,
       where it waits at the bottom of the screen, also when the statement
       reaches it */
    const st = root.querySelector('.hq-statement'), stacked = matchMedia('(max-width: 1099px)');
    const hits = () => {
      const a = st.getBoundingClientRect(), b = down.getBoundingClientRect();
      return a.bottom > b.top - 12 && a.top < b.bottom;
    };
    const cue = () => down.classList.toggle('is-gone', scrollY > 60 || (stacked.matches && hits()));
    addEventListener('scroll', cue, { passive: true });
    addEventListener('resize', cue);
    addEventListener('load', cue);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(cue);
    setTimeout(cue, 700);   // after the pill settles above an open cookie banner
    cue();
  }
  const pixel = true, warm = true;   // the 16-bit cloud at first light
  let bubbleMax = 0, tops = null, topScale = 4, L = 0, W = 0, H = 0, T = 0, slots = [], center = [0, 0], gen = 0, onScreen = true, next = 0;
  const onStage = new Set();

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function seeded(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  function layout() {
    const r = root.getBoundingClientRect();
    W = r.width; H = r.height;
    const wide = W >= 1100;
    /* slots: x, height (pixel: lift above the cloud's local top; nebula: y of
       the bubble's bottom), tail side, column, and whether it sits above
       another slot in its column (then it waits for that lane to clear) */
    if (wide) {
      L = Math.max(logo.getBoundingClientRect().right - r.left + 72, W * 0.5);
      T = Math.round(H * 0.64);
      const R = W - Math.max(40, W * 0.05), colW = Math.min(300, Math.floor((R - L - 24) / 2)), x0 = L, x1 = L + colW + 24;
      bubbleMax = colW;
      slots = pixel
        ? [{ x: x0, lift: 22, flip: 0, col: 0 }, { x: x1, lift: 54, flip: 1, col: 1 },
           { x: x0, lift: 190, flip: 0, col: 0, high: 1 }, { x: x1, lift: 220, flip: 1, col: 1, high: 1 }]
        : [{ x: x0, y: T - 40, flip: 0, col: 0, depth: 1 }, { x: x1, y: T - 130, flip: 0, col: 1, depth: 0.86 },
           { x: x0 + 20, y: T - 250, flip: 0, col: 2, depth: 0.8 }, { x: x1, y: T - 330, flip: 0, col: 3, depth: 0.92 }];
      center = [(L + R) / 2, T - 150];
      // short laptop screens: drop the slots that would reach up under the header
      slots = slots.filter((s) => pixel ? !s.high || T - s.lift - 200 > 96 : s.y - 64 > 96);
    } else {
      L = 0; bubbleMax = 0;
      T = Math.round(H - (W < 600 ? 190 : 200));
      const bw = W < 600 ? Math.floor((W - 36) / 2) : 260;
      slots = pixel
        ? [{ x: 12, lift: 18, flip: 0, col: 0 }, { x: W - 12 - bw, lift: 70, flip: 1, col: 1 }]
        : [{ x: 20, y: T - 10, flip: 0, col: 0, depth: 1 }, { x: W - 20 - bw, y: T - 120, flip: 0, col: 1, depth: 0.88 }];
      if (W >= 600) slots.push(pixel ? { x: W / 2 - bw / 2, lift: 150, flip: 0, col: 2 } : { x: W / 2 - bw / 2, y: T - 220, flip: 0, col: 2, depth: 0.8 });
      center = [W / 2, T - 90];
    }
    if (pixel) draw();
  }

  /* ---- the 16-bit dusk: sky behind, cloud bank in front ---- */
  /* A few of the brighter stars twinkle: one CSS pixel per star over the sky
     canvas, blinking in hard steps (opacity only, so it stays on the
     compositor). The brightest also flash a small pixel cross now and then. */
  const tw = document.createElement('div');
  tw.className = 'hq-twinkle';
  tw.setAttribute('aria-hidden', 'true');
  sky.after(tw);
  function twinkle(lit, S) {
    const r = seeded(17);
    tw.innerHTML = lit.map(([x, y, b]) => {
      const dur = (2.6 + r() * 3.4).toFixed(2), del = (-r() * 6).toFixed(2);
      const v = Math.round(110 + b * 145), col = 'rgb(' + v + ',' + Math.round(v * 0.9) + ',' + Math.round(v * 0.72) + ')';
      return '<i' + (b > 0.85 ? ' class="hq-glint"' : '') + ' style="left:' + x * S + 'px;top:' + y * S + 'px;--s:' + S + 'px;--c:' + col + ';--d:' + dur + 's;--dl:' + del + 's"></i>';
    }).join('');
  }

  function draw() {
    const S = W < 600 ? 3 : 4, w = Math.ceil(W / S), h = Math.ceil(H / S);
    for (const c of [sky, cloud]) { c.width = w; c.height = h; }
    const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    // sky: banded and dithered at the seams, lightest at the cloud line
    // (night: neutral ink; dawn: warm dark brown; blue: a daytime sky,
    // html[data-hero-sky="blue"], deep enough at the top for the white logo;
    // twilight: indigo to rose with a giant low sun, html[data-hero-sky="twilight"];
    // afterglow: indigo to blue with orange clouds, html[data-hero-sky="afterglow"])
    const skyLook = document.documentElement.dataset.heroSky, blue = skyLook === 'blue', twilight = skyLook === 'twilight', glow = skyLook === 'afterglow';
    const bands = (glow
      ? ['#1e1a55', '#262062', '#2f2870', '#36337c', '#38438a', '#365499', '#3265a5', '#2f75ae']
      : twilight
      ? ['#2a2772', '#342f7e', '#40368a', '#4f3c95', '#61439d', '#7647a0', '#8c4c9f', '#a0539b']
      : blue
      ? ['#1b3f8f', '#1f4a9e', '#2456ad', '#2a62bb', '#3170c8', '#3a7fd4', '#458ede', '#539ce6']
      : warm
      ? ['#0e0707', '#130908', '#180b09', '#1d0d0a', '#230f0b', '#29110c', '#2f130d', '#36150e']
      : ['#07080b', '#090a0e', '#0b0c11', '#0e0f14', '#111318', '#14161c', '#181a21', '#1c1e26']).map(hex);
    let img = sky.getContext('2d').createImageData(w, h), d = img.data;
    const tA = Math.round(T / S);
    for (let y = 0; y < h; y++) {
      const t = Math.min(1, y / (tA + 20)) * (bands.length - 1), k = Math.floor(t), f = t - k;
      for (let x = 0; x < w; x++) {
        const c = bands[Math.min(bands.length - 1, f > bay(x, y) ? k + 1 : k)], i = (y * w + x) * 4;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
    }
    if (glow) {   // the same round clouds as the big one, further off, clear of the menu and the copy
      const at = root.getBoundingClientRect(), foot = (root.querySelector('.hq-cta').getBoundingClientRect().bottom - at.top) / S;
      const far = W >= 1100
        ? [[w * 0.93, tA * 0.56, w * 0.36, h * 0.27], [w * 0.57, tA * 0.33, w * 0.17, h * 0.11]]
        : [[w * 0.88, foot + (tA - foot) * 0.62, w * 0.5, (tA - foot) * 0.6], [w * 0.1, foot + (tA - foot) * 0.88, w * 0.36, (tA - foot) * 0.4]];
      const tone = floatingPuffs(w, h, 5, far.map(c => [...c, 0.8])), tones = ['#ffeab0', '#ffd07a', '#ffb050', '#f78c3a', '#dc6a38', '#b04c42', '#7f3b54', '#57305f', '#3d1f4c'].map(hex);
      for (let i = 0; i < tone.length; i++) if (tone[i] >= 0) {   // a little of the sky in them, for distance
        const q = i * 4, c = tones[tone[i]]; for (let a = 0; a < 3; a++) d[q + a] = Math.round(c[a] * 0.92 + d[q + a] * 0.08);
      }
    }
    if (twilight) {   // the sun, rising out of the cloud: flat bands, dithered where they meet, with thin streaks across it
      const small = W < 1100, R = Math.round(small ? Math.min(w * 0.36, 60) : Math.min(w * 0.18, h * 0.3)), cx = Math.round(w * (small ? 0.6 : 0.735)), cy = Math.round(tA - R * 0.22);
      const SUN = ['#fff3d2', '#ffe0ae', '#ffc391', '#ffa283', '#fb8486'].map(hex), pix = (x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
      for (let y = cy - R + 1; y < cy + R; y++) {
        const half = Math.sqrt(Math.max(0, R * R - R - (y - cy) ** 2)), t = (y - cy + R) / (1.25 * R) * SUN.length;
        for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
          const f = t - Math.floor(t), k = Math.floor(t) + (f > 0.45 && (f - 0.45) / 0.55 > bay(x, y) ? 1 : 0);
          pix(x, y, SUN[Math.min(SUN.length - 1, k)]);
        }
      }
      const streak = hex('#d47aa9');
      [[-0.62, 1.2, -0.5, 2], [-0.3, 1.7, 0.55, 3], [-0.02, 1.5, -0.6, 3], [0.16, 1.1, 0.7, 2]].forEach(([u, len, off, th]) => {
        const y0 = Math.round(cy + u * R), mid = cx + off * R, half = len * R / 2;
        for (let q = 0; q < th; q++) {
          const cut = [0.72, 1, 0.5][q] * half, o = q === 2 ? half * 0.2 : 0;
          for (let x = Math.round(mid - cut + o); x < mid + cut + o; x++) pix(x, y0 + q, streak);
        }
      });
    }
    const rs = seeded(9), cr = root.querySelector('.hq-copy').getBoundingClientRect(), rr = root.getBoundingClientRect();
    const keep = [(cr.left - rr.left) / S - 4, (cr.top - rr.top) / S, (cr.right - rr.left) / S, (cr.bottom - rr.top) / S, (W < 1100 ? 0 : 24)];
    const hdr = 84 / S;   // and none behind the fixed header
    const lit = [];       // the brighter stars, which twinkle
    for (let n = Math.round(w * h / 900); n--;) {
      const x = Math.floor(rs() * w), y = Math.floor(rs() * tA * 0.85), b = rs(), i = (y * w + x) * 4;
      if (y < hdr || (x > keep[0] && x < keep[2] + keep[4] && y > keep[1] && y < keep[3])) continue;
      if (warm && b < 0.4) continue;   // dawn: fewer, and warm
      if (blue || glow || (twilight && y > tA * 0.5)) continue;   // none by day; at twilight only high up, clear of the sun
      lit.push([x, y, b]);   // drawn by twinkle() as blinking pixels instead of in the canvas
    }
    sky.getContext('2d').putImageData(img, 0, 0);
    twinkle(lit, S);

    // cloud: puffs painted back to front, each shaded as a ball lit from the
    // upper left (seven tones, Bayer-dithered where they meet). Towers behind, then rows that step down (and out to the left on
    // wide screens) to the bottom edge, then a low cloud sea along the bottom.
    const rc = seeded(31), wide = W >= 1100, unit = wide ? 1 : 0.72;
    const OUT = hex(glow ? '#3d1f4c' : twilight ? '#5a3488' : blue ? '#4a6aa8' : warm ? '#8f3a2a' : '#1a1c24'), TONES = (glow
      ? ['#ffeab0', '#ffd07a', '#ffb050', '#f78c3a', '#dc6a38', '#b04c42', '#7f3b54', '#57305f']   // gold, orange, rust, violet
      : twilight
      ? ['#fff0e6', '#ffd6d4', '#fbb4c8', '#ea92bf', '#cb76ba', '#a45fb0', '#7d4ca2', '#5c3c90']   // cream, pink, orchid, violet
      : blue
      ? ['#ffffff', '#f4f8ff', '#e2ecfb', '#cbdcf4', '#b0c8ec', '#93b1e0', '#7898cf', '#5e7fbb']   // white to soft blue-gray
      : warm
      ? ['#fff5e0', '#ffdfb0', '#ffc183', '#f79a62', '#dc744f', '#b65444', '#8a3b37', '#5f282a']   // cream, peach, coral, rust, maroon
      : ['#ffffff', '#eceef2', '#d4d7de', '#b6bac4', '#979ba7', '#7a7e8a', '#61646f', '#4b4e58']).map(hex);
    img = cloud.getContext('2d').createImageData(w, h); d = img.data;
    const puff = (cx, cy, r, dark, rim) => {
      for (let y = Math.max(0, cy - r); y < Math.min(h, cy + r + 1); y++) {
        for (let x = Math.max(0, cx - r); x < Math.min(w, cx + r + 1); x++) {
          const dx = (x - cx) / r, dy = (y - cy) / r, dist = Math.hypot(dx, dy);
          if (dist * r > r - 0.5) continue;   // r - 0.5: no lone pixel on top of each puff
          let c;
          {   // shading alone separates the puffs: no seam lines, which read as stray dashes
            const light = -(dy * 0.82 + dx * 0.4) * Math.min(1, 0.4 + dist);
            const t = (1 - light) / 2 * 5 + dark + (bay(x, y) - 0.5) * 0.9;
            c = TONES[Math.max(0, Math.min(TONES.length - 1, Math.round(t)))];
          }
          const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        }
      }
    };
    const a0 = Math.round((wide ? L - 40 : -10) / S), base = tA + Math.round(14 * unit);
    for (let x = a0 + Math.round(30 * unit); x < w + 20;) {        // towers, behind
      const r = Math.round((10 + rc() * 12) * unit);
      if (rc() < 0.8) puff(x, base - Math.round((4 + rc() * 12) * unit), r, -0.3, 1);
      x += Math.round((r * 1.4 + 8 + rc() * 18) * unit);
    }
    const step = Math.round(17 * unit);
    for (let k = 0, y = base; y < h + 30; k++, y += step) {          // rows, front-most last
      let x = a0 + (wide ? -k * 9 : 0) + (k % 2 ? Math.round(8 * unit) : 0);
      while (x < w + 30) {
        const r = Math.round((14 + rc() * 11) * unit * (k ? 1.3 : 1));
        puff(x, y + Math.round(rc() * 4), r, Math.min(2, k * 0.5), k === 0 ? 1 : k === 1 ? 2 : 0);
        x += Math.round(r * 1.2);
      }
    }
    if (wide) {                                                      // low cloud sea, bottom left
      for (let x = -6; x < a0 + 10;) { const r = Math.round(7 + rc() * 7); puff(x, h - 3 + Math.round(r * 0.35), r, 0.4, 1); x += Math.round(r * 1.3); }
    }
    // clean edge: no one-pixel spikes or notches on the silhouette, then one
    // unbroken outline along its top and sides (outside the canvas counts as
    // cloud, except above it)
    const solid = (x, y) => y >= 0 && (x < 0 || x >= w || y >= h || d[(y * w + x) * 4 + 3] > 0);
    for (let pass = 0; pass < 3; pass++) {
      let changed = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4, n = solid(x, y - 1) + solid(x, y + 1) + solid(x - 1, y) + solid(x + 1, y);
          if (d[i + 3] && n <= 1) { d[i + 3] = 0; changed++; }                 // a spike or a stray
          else if (!d[i + 3] && n >= 3) {                                        // a notch: fill from below or beside
            const j = solid(x, y + 1) && y + 1 < h ? i + w * 4 : solid(x - 1, y) && x > 0 ? i - 4 : i + 4;
            d[i] = d[j]; d[i + 1] = d[j + 1]; d[i + 2] = d[j + 2]; d[i + 3] = 255; changed++;
          }
        }
      }
      if (!changed) break;
    }
    const edge = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] && (!solid(x, y - 1) || !solid(x - 1, y) || !solid(x + 1, y))) edge.push((y * w + x) * 4);
      }
    }
    for (const i of edge) { d[i] = OUT[0]; d[i + 1] = OUT[1]; d[i + 2] = OUT[2]; }
    cloud.getContext('2d').putImageData(img, 0, 0);
    tops = new Float32Array(w);
    for (let x = 0; x < w; x++) { let y = 0; while (y < h && d[(y * w + x) * 4 + 3] === 0) y++; tops[x] = y * S; }
    topScale = S;
    for (const c of [sky, cloud]) { c.style.width = w * S + 'px'; c.style.height = h * S + 'px'; }
  }



  /* ---- questions in flight ---- */
  function pick() {
    for (let k = 0; k < questions.length; k++) {
      const i = (next + k) % questions.length;
      if (!onStage.has(i)) { next = i + 1; return i; }
    }
    return 0;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function bubble(slot, i) {
    const el = document.createElement('p');
    el.className = 'hq-q' + (slot.flip ? ' is-flip' : '');
    el.innerHTML = questions[i];
    if (bubbleMax) el.style.maxWidth = bubbleMax + 'px';
    layer.appendChild(el);
    const bw = el.offsetWidth, bh = el.offsetHeight;
    const jx = pixel && bubbleMax ? Math.round((Math.random() - 0.5) * Math.max(0, bubbleMax - bw + 40)) : 0;
    const x = Math.max(slot.x - 10, Math.min(slot.x + jx, W - bw - 16));
    let y, low = 0;
    if (pixel) {
      let top = Infinity;   // the cloud's highest point under this bubble
      for (let c = Math.floor(x / topScale); c <= Math.ceil((x + bw) / topScale); c++) if (tops && c >= 0 && c < tops.length) top = Math.min(top, tops[c]);
      if (!isFinite(top)) top = T;
      y = Math.max(92, top - slot.lift - Math.round(Math.random() * 26) - bh - 22);   // 22: room for the tail; 92: clear of the header
      low = top + 26;                           // fully hidden behind the cloud
    } else y = Math.max(92, slot.y - bh);
    return { el, x, y, low, bw, bh };
  }
  const play = (el, frames, ms) => el.animate(frames, { duration: ms, fill: 'forwards' }).finished.catch(() => {});
  const until = async (test, g) => { while (!test() && g === gen) await wait(100); };
  const lanes = {};

  async function run(slot, g, delay) {
    await wait(delay);
    const lane = lanes[slot.col] || (lanes[slot.col] = { low: false, transit: false });
    while (g === gen) {
      if (!onScreen || document.hidden) { await wait(600); continue; }
      const i = pick();
      onStage.add(i);
      if (pixel) {
        // a high bubble crosses its lane's low slot on the way up and down, so
        // it only travels while that slot is empty; a low one waits for it
        if (slot.high) { await until(() => !lane.low, g); lane.transit = true; }
        else { await until(() => !lane.transit, g); lane.low = true; }
        const b = bubble(slot, i), at = `translate(${b.x}px, ${b.y}px)`, down = `translate(${b.x}px, ${b.low}px)`;
        b.el.style.transform = down;
        await play(b.el, [{ transform: down, easing: 'steps(7, end)' }, { transform: `translate(${b.x}px, ${b.y - 9}px)`, offset: 0.82, easing: 'steps(2, end)' }, { transform: at }], 620);
        if (slot.high) lane.transit = false;
        await wait(3800);
        if (slot.high) { await until(() => !lane.low, g); lane.transit = true; }
        await play(b.el, [{ transform: at, easing: 'steps(6, end)' }, { transform: down }], 700);
        b.el.remove();
        if (slot.high) lane.transit = false; else lane.low = false;
      } else {
        const b = bubble(slot, i), s = slot.depth || 1;
        const c = `translate(${center[0] - b.bw / 2}px, ${center[1] - b.bh / 2}px) scale(0.4)`, at = `translate(${b.x}px, ${b.y}px) scale(${s})`;
        const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
        b.el.style.transformOrigin = '0 0';
        await play(b.el, [{ transform: c, opacity: 0, filter: 'blur(12px)', easing: ease }, { transform: at, opacity: 0.55 + s * 0.45, filter: 'blur(0px)' }], 1500);
        await wait(3600);
        await play(b.el, [{ transform: at, opacity: 0.55 + s * 0.45, filter: 'blur(0px)', easing: 'cubic-bezier(0.55, 0, 0.8, 0.2)' }, { transform: c, opacity: 0, filter: 'blur(12px)' }], 1300);
        b.el.remove();
      }
      onStage.delete(i);
      await wait(500 + Math.random() * 1500);
    }
  }

  addEventListener('herochange', () => { if (pixel) draw(); });   // the preview's hero sky switch

  function start() {
    gen++;
    layer.replaceChildren();
    onStage.clear();
    layout();
    for (const k in lanes) delete lanes[k];
    if (reduced) {
      slots.forEach((s, k) => { const b = bubble(s, k); b.el.style.transform = `translate(${b.x}px, ${b.y}px)` + (pixel ? '' : ` scale(${s.depth || 1})`); if (!pixel) b.el.style.opacity = 0.55 + (s.depth || 1) * 0.45; b.el.style.transformOrigin = '0 0'; });
      return;
    }
    slots.forEach((s, k) => run(s, gen, (s.high ? 80 + k * 120 : 900 + k * 350) + Math.random() * 150));
  }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(root);
  /* the big logo is on screen: the header's small one steps aside */
  new IntersectionObserver(([e]) => { document.documentElement.classList.toggle('hq-logo-in', e.isIntersecting); }, { rootMargin: '-72px 0px 0px 0px' }).observe(logo);
  let rt = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW && Math.abs(root.offsetHeight - H) < 120) return;   // ignore phone toolbar resizes
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(start, 200);
  });
  const boot = start;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
})();

/* ---------- GSAP ---------- */
if (window.gsap) {
  gsap.registerPlugin(ScrollTrigger);
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
  }

  /* Split lines into chars */
  document.querySelectorAll('.split').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.innerHTML = ch === ' ' ? '&nbsp;' : ch;
      el.appendChild(s);
    });
  });

  if (!reduced) {
    /* Hero intro.
       html.pre-anim (set inline in <head>) holds the hero hidden until GSAP is
       ready, so it can no longer paint at full opacity and then re-animate.
       fromTo renders its start state immediately, so the tweens are built first
       and the gate is released only once the inline opacity:0 is in place. */
    function playHeroIntro() {
      /* One entrance: a short fade and rise, top to bottom */
      gsap.fromTo('.hero-logo-img, .hero-tagline, .hero-sub, .hero-cta, .hq-logo-img, .hq-tagline, .hq-sub, .hq-statement, .hq-cta, .hq-down',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, delay: 0.1 });
      gsap.fromTo('.site-header',
        { opacity: 0 },
        { opacity: 1, duration: 0.6, ease: 'power3.out', delay: 0.3 });
      document.documentElement.classList.remove('pre-anim');
    }

    /* Wait for the webfonts so the tagline can't reflow mid-animation, but never
       hold the hero hostage to a slow font request. */
    if (document.fonts && document.fonts.ready) {
      let started = false;
      const once = () => { if (!started) { started = true; playHeroIntro(); } };
      document.fonts.ready.then(once);
      setTimeout(once, 1200);
    } else {
      playHeroIntro();
    }

    /* Generic reveals */
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      gsap.from(el, {
        opacity: 0,
        y: 12,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' }
      });
    });

    /* Why-us chart: the two bars rise once, then their values appear */
    const wvBars = document.querySelectorAll('.wv-bar');
    if (wvBars.length) {
      gsap.set(wvBars, { scaleY: 0, transformOrigin: '50% 100%' });
      gsap.set('.wv-val', { opacity: 0 });
      gsap.timeline({ scrollTrigger: { trigger: '.why-viz', start: 'top 78%' } })
        .to(wvBars, { scaleY: 1, duration: 0.8, ease: 'power3.out', stagger: 0.12 })
        .to('.wv-val', { opacity: 1, duration: 0.4, stagger: 0.12 }, '-=0.4');
    }

    /* Client logos: one staggered entrance */
    gsap.from('.client', {
      opacity: 0,
      y: 12,
      duration: 0.6,
      ease: 'power3.out',
      stagger: 0.06,
      scrollTrigger: { trigger: '.client-row', start: 'top 88%' }
    });

    /* Contact title chars */
    gsap.from('.contact-title .char', {
      yPercent: 110,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.03,
      scrollTrigger: { trigger: '.contact', start: 'top 70%' }
    });
  }

  /* Counters */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = parseFloat(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    if (reduced) { el.textContent = prefix + to + suffix; return; }
    const obj = { v: 0 };
    gsap.to(obj, {
      v: to,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
      onUpdate: () => { el.textContent = prefix + Math.round(obj.v) + suffix; }
    });
  });
}

/* ---------- Header state ---------- */
const header = document.querySelector('.site-header');
addEventListener('scroll', () => {
  header.classList.toggle('scrolled', scrollY > 40);
}, { passive: true });

/* ---------- Navigation ---------- */
(function initNav() {
  const header = document.querySelector('.site-header');
  const nav = document.getElementById('siteNav');
  const toggle = document.getElementById('navToggle');
  if (!header || !nav || !toggle) return;

  function closeMenu() {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  });

  /* Smooth-scroll in-page anchors, offset for the fixed header */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = id === '#top' ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (nav.classList.contains('open')) closeMenu();
      const offset = header.offsetHeight + 6;
      if (lenis) {
        lenis.scrollTo(id === '#top' ? 0 : target, { offset: -offset });
      } else {
        const y = id === '#top' ? 0 : target.getBoundingClientRect().top + scrollY - offset;
        scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
  });

  /* Scrollspy: highlight the section currently in view */
  const linkFor = {};
  nav.querySelectorAll('a').forEach((a) => { linkFor[a.getAttribute('href').slice(1)] = a; });
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      nav.querySelectorAll('a').forEach((l) => l.classList.remove('active'));
      const a = linkFor[en.target.id];
      if (a) a.classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['results', 'services', 'why', 'clients', 'contact'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
})();

/* ---------- What We Do: tabs / phone accordion ----------
   Desktop: exactly one service open; the thumb glides under its tab and the
   old panel clears before the new one enters (--enter) from the direction you
   moved along the row (--dir).
   Arrow keys, Home and End move between tabs. Phones: each item opens and
   closes on its own. Numbers marked data-count="from-to" count up on open. */
(function initWWD() {
  const tabs = document.querySelector('.wwd-tabs');
  if (!tabs) return;
  const items = [...tabs.querySelectorAll('.wwd-item')];
  const buttons = items.map((it) => it.querySelector('.wwd-tab'));
  const thumb = tabs.querySelector('.wwd-thumb');
  const phone = matchMedia('(max-width: 900px)');
  let active = Math.max(0, items.findIndex((it) => it.classList.contains('is-open')));
  let ready = false;

  function countUp(item) {
    item.querySelectorAll('[data-count]').forEach((el) => {
      const [from, to] = el.dataset.count.split('-').map(Number);
      const suffix = el.dataset.countSuffix || '';
      if (reduced) { el.textContent = to + suffix; return; }
      const delay = (parseFloat(el.style.getPropertyValue('--d')) || 0) +
        (parseFloat(tabs.style.getPropertyValue('--enter')) || 0);
      const dur = 1000;
      let t0 = 0;
      el.textContent = from + suffix;
      const step = (now) => {
        if (!item.classList.contains('is-open')) { el.textContent = to + suffix; return; }
        if (!t0) t0 = now + delay;
        const k = Math.min(1, Math.max(0, (now - t0) / dur));
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(from + (to - from) * e) + suffix;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  function setOpen(i, open) {
    items[i].classList.toggle('is-open', open);
    buttons[i].setAttribute('aria-expanded', String(open));
    if (open && ready) countUp(items[i]);
  }

  function placeThumb() {
    if (!thumb || phone.matches) return;
    const b = buttons[active];
    thumb.style.setProperty('--thumb-x', b.offsetLeft + 'px');
    thumb.style.setProperty('--thumb-y', (b.offsetTop + b.offsetHeight - 2) + 'px');
    thumb.style.setProperty('--thumb-w', b.offsetWidth + 'px');
  }

  function paintHue() {
    const hue = items[active].dataset.hue;
    if (hue) tabs.dataset.hue = hue; else delete tabs.dataset.hue;
  }

  // The old panel plays its 150ms exit (CSS) while the new one waits EXIT ms;
  // .is-leaving stays a little longer so the exit always finishes faded out
  const EXIT = reduced ? 0 : 170;
  const leaving = new Map();
  function leave(i) {
    if (!EXIT) return;
    clearTimeout(leaving.get(i));
    items[i].classList.add('is-leaving');
    leaving.set(i, setTimeout(() => items[i].classList.remove('is-leaving'), EXIT + 200));
  }

  function select(i) {
    if (i === active) return;
    tabs.style.setProperty('--dir', i > active ? 1 : -1);
    tabs.style.setProperty('--enter', EXIT + 'ms');
    clearTimeout(leaving.get(i));
    items[i].classList.remove('is-leaving');
    setOpen(active, false);
    leave(active);
    active = i;
    setOpen(i, true);
    paintHue();
    placeThumb();
  }

  buttons.forEach((b, i) => {
    b.addEventListener('click', () => {
      if (phone.matches) {
        const open = !items[i].classList.contains('is-open');
        tabs.style.setProperty('--dir', 1);
        tabs.style.setProperty('--enter', '0ms');
        setOpen(i, open);
        if (open) active = i;
      } else {
        select(i);
      }
    });
    b.addEventListener('keydown', (e) => {
      if (phone.matches) return;
      const last = buttons.length - 1;
      const to = {
        ArrowRight: i === last ? 0 : i + 1, ArrowDown: i === last ? 0 : i + 1,
        ArrowLeft: i === 0 ? last : i - 1, ArrowUp: i === 0 ? last : i - 1,
        Home: 0, End: last
      }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      buttons[to].focus();
      select(to);
    });
  });

  // Back on desktop: keep exactly one open (the last one opened on the phone)
  phone.addEventListener('change', () => {
    if (phone.matches) return;
    items.forEach((_, k) => setOpen(k, k === active));
    paintHue();
    placeThumb();
  });

  addEventListener('resize', placeThumb);
  if (document.fonts) document.fonts.ready.then(placeThumb);
  paintHue();
  placeThumb();
  // No transition on the very first placement
  requestAnimationFrame(() => thumb && thumb.classList.add('is-live'));

  // Hold the first panel's entrance until the section is on screen
  const start = () => {
    ready = true;
    tabs.classList.add('is-ready');
    countUp(items[active]);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      start();
      io.disconnect();
    }, { threshold: 0.25 });
    io.observe(tabs);
  } else {
    start();
  }
})();

/* ---------- Park animations while their section is off screen ---------- */
(function initOffscreenPause() {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      en.target.classList.toggle('is-offscreen', !en.isIntersecting);
    });
  }, { rootMargin: '150px 0px' });
  document.querySelectorAll('main > section, .marquee').forEach((el) => io.observe(el));
})();

