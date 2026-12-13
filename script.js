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
  // sky colour from the top (0) to the horizon (1). Everything above u = 0.88 stays deep
  // enough for --ink-2 body text to keep at least 4.8:1 at every scroll position; the warm
  // light is packed into the last few bands above the mountains.
  const EARLY = stops([[0, '#0b0d17'], [0.3, '#0d1229'], [0.6, '#101a3d'], [0.8, '#16234c'], [0.88, '#1e2c55'],
    [0.94, '#3a3d58'], [0.975, '#5f4c48'], [1, '#7c5a3a']]);
  const FULL = stops([[0, '#0c0f1e'], [0.2, '#0f1630'], [0.4, '#131f45'], [0.6, '#182a58'], [0.75, '#1d3262'],
    [0.86, '#24396a'], [0.91, '#4a4a6a'], [0.95, '#a0745a'], [0.98, '#d8964f'], [1, '#e3a552']]);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const snap = c => c.map(v => Math.max(0, Math.min(248, Math.round(v / 8) * 8)));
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

  let S, W, H, hz, sunX, far, near, stars, clouds, drawn = -1;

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
    stars = Array.from({ length: Math.round(W * H / 1500) }, () => [Math.floor(rnd() * W), Math.floor(rnd() * hz * 0.5), rnd()]);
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
    drawn = -1;
  }

  function draw(p) {
    const img = ctx.createImageData(W, H), d = img.data;
    const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
    const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

    // sky: bands that get narrower toward the horizon, dithered where they meet
    const NB = 18, bands = [];
    for (let k = 0; k <= NB; k++) bands.push(snap(skyAt(Math.min(1, ((k + 0.5) / NB) ** (1 / 1.5)), p)));
    const rowSky = [];
    for (let y = 0; y < hz; y++) {
      const t = (y / hz) ** 1.5 * NB, k = Math.floor(t), edge = (t - k - 0.78) / 0.22;   // dither only the seam
      rowSky.push([bands[k], bands[Math.min(NB, k + 1)], edge]);
      for (let x = 0; x < W; x++) put(x, y, edge > bayer(x, y) ? bands[Math.min(NB, k + 1)] : bands[k]);
    }

    // stars, gone by mid-dawn
    const starFade = clamp01(1 - p / 0.55);
    if (starFade > 0) {
      for (const [x, y, b] of stars) {
        const base = rowSky[y][0];
        put(x, y, snap(mix(base, [210, 220, 240], starFade * (0.25 + 0.45 * b))));
      }
    }

    // sun: rises from below the horizon into the gap in the mountains
    const R = W < 180 ? 7 : 9;
    const cy = Math.round(hz + R + 1 - p * (R + 15));
    const core = snap(mix([246, 196, 120], [255, 236, 190], p)), rim = snap(mix([214, 140, 80], [244, 178, 98], p));
    for (let y = cy - R - 3; y <= cy + R + 3; y++) {
      if (y < 0 || y >= hz) continue;
      for (let x = sunX - R - 3; x <= sunX + R + 3; x++) {
        const dd = Math.hypot(x - sunX, y - cy);
        if (dd <= R - 1.2) put(x, y, core);
        else if (dd <= R + 0.4) put(x, y, rim);
        else if (dd <= R + 2.6 && p > 0.15 && ((x + y) & 1) === 0) put(x, y, snap(mix(rowSky[y][0], rim, 0.45)));
      }
    }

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

    // far range (backlit, a warm rim near the sun), then near hills down to the shore
    const shore = hz + 2;
    const farCol = snap(mix([22, 27, 54], [48, 46, 78], p)), nearCol = [15, 17, 25];
    for (let x = 0; x < W; x++) {
      const light = p * clamp01(1 - Math.abs(x - sunX) / (W * 0.38));
      const top = hz - far[x];
      for (let y = top; y < hz; y++) put(x, y, y === top ? snap(mix(farCol, [226, 156, 96], light * 0.7)) : farCol);
      const ntop = hz - near[x];
      for (let y = ntop; y <= shore; y++) put(x, y, y === ntop ? snap(mix(nearCol, [196, 128, 80], light * 0.55)) : nearCol);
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
    const q = Math.round(progress() * STEPS);
    if (q !== drawn) { drawn = q; draw(q / STEPS); }
  };
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { layout(); update(); }, 120); });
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

/* ---------- three.js particle field ----------
   Kept deliberately quiet: faint neutral dots, slow swell, so the logo and the
   button lead. The cursor only lifts nearby dots a little. */
(function initWebGL() {
  const canvas = document.getElementById('webgl');
  if (!canvas || !window.THREE || reduced) { if (canvas && reduced) canvas.style.opacity = 0.35; if (!window.THREE) return; }
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 2.2, 9);
    camera.lookAt(0, 0, 0);

    const COLS = 100, ROWS = 46;
    const COUNT = COLS * ROWS;
    const positions = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const dot = new THREE.Color('#7A8194');
    let i = 0;
    for (let x = 0; x < COLS; x++) {
      for (let z = 0; z < ROWS; z++) {
        positions[i * 3] = (x / (COLS - 1) - 0.5) * 34;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = (z / (ROWS - 1) - 0.5) * 18;
        colors[i * 3] = dot.r; colors[i * 3 + 1] = dot.g; colors[i * 3 + 2] = dot.b;
        i++;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const sprite = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.4, 'rgba(255,255,255,0.5)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();

    const mat = new THREE.PointsMaterial({
      size: 0.09,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE.Points(geo, mat);
    points.position.y = -1.4;
    scene.add(points);

    let mx = 0, my = 0;
    addEventListener('pointermove', (e) => {
      mx = (e.clientX / innerWidth - 0.5) * 2;
      my = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });

    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    addEventListener('resize', resize);
    renderer.render(scene, camera);

    let visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

    const pos = geo.attributes.position;
    const col = geo.attributes.color;
    const base = colors.slice();
    const clock = new THREE.Clock();

    /* Mouse glow: dots brighten near the cursor's point on the field */
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let gx = 0, gz = 0, glow = 0, wasGlow = false;
    const GLOW_R2 = 3.4 * 3.4;

    function frame() {
      const t = clock.getElapsedTime() * 0.55;
      for (let j = 0; j < COUNT; j++) {
        const x = pos.array[j * 3];
        const z = pos.array[j * 3 + 2];
        pos.array[j * 3 + 1] =
          Math.sin(x * 0.45 + t * 0.9) * 0.45 +
          Math.cos(z * 0.55 + t * 0.7) * 0.35 +
          Math.sin((x + z) * 0.2 + t * 0.4) * 0.25;
      }
      pos.needsUpdate = true;

      ndc.set(mx, -my);
      raycaster.setFromCamera(ndc, camera);
      const dir = raycaster.ray.direction, org = raycaster.ray.origin;
      let targetGlow = 0, tx = gx, tz = gz;
      if (dir.y < -0.001) {
        const tHit = (points.position.y - org.y) / dir.y;
        if (tHit > 0) {
          tx = org.x + dir.x * tHit;
          tz = org.z + dir.z * tHit;
          targetGlow = 1;
        }
      }
      gx += (tx - gx) * 0.12;
      gz += (tz - gz) * 0.12;
      glow += (targetGlow - glow) * 0.08;

      /* Only touch the color buffer while the glow is active (or fading out). */
      if (glow > 0.003 || wasGlow) {
        for (let j = 0; j < COUNT; j++) {
          const dx = pos.array[j * 3] - gx;
          const dz = pos.array[j * 3 + 2] - gz;
          let f = glow * Math.max(0, 1 - (dx * dx + dz * dz) / GLOW_R2);
          f = f * f * 0.7;
          col.array[j * 3]     = Math.min(1, base[j * 3]     * (1 + f));
          col.array[j * 3 + 1] = Math.min(1, base[j * 3 + 1] * (1 + f));
          col.array[j * 3 + 2] = Math.min(1, base[j * 3 + 2] * (1 + f));
        }
        col.needsUpdate = true;
        wasGlow = glow > 0.003;
      }

      /* Gentle parallax only. Moving the camera while lookAt() stays fixed reads as
         the whole field swivelling, so keep the travel small. */
      camera.position.x += (mx * 0.45 - camera.position.x) * 0.03;
      camera.position.y += (2.2 - my * 0.26 - camera.position.y) * 0.03;
      camera.lookAt(0, -0.5, 0);
      renderer.render(scene, camera);
    }
    window.__mmFrame = frame;

    (function tick() {
      requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      frame();
    })();
  } catch (e) {
    canvas.style.display = 'none';
  }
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
      gsap.fromTo('.hero-logo-img, .hero-tagline, .hero-sub, .hero-cta',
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

/* ---------- The Numbers: zigzag slot reel ---------- */
(function initNumbers() {
  const track = document.getElementById('numsTrack');
  if (!track) return;
  const slides = [...track.querySelectorAll('[data-slide]')];
  const cols = slides.map((s) => s.querySelector('.nums-col') || s);
  const dots = [...track.querySelectorAll('[data-dot]')];
  const hint = track.querySelector('[data-hint]');
  const N = slides.length;
  if (!N) return;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function run() {
    const rect = track.getBoundingClientRect();
    const max = rect.height - innerHeight;
    const p = max > 0 ? clamp(-rect.top / max, 0, 1) : 0;
    const idx = p * (N - 1);
    for (let i = 0; i < N; i++) {
      const s = slides[i];
      const d = i - idx;
      const ad = Math.abs(d);
      const vis = ad < 1.05;
      s.style.visibility = vis ? 'visible' : 'hidden';
      s.classList.toggle('is-out', !vis);
      if (!vis) continue;
      const a = clamp(d, -1, 1);
      const dir = i % 2 === 0 ? 1 : -1;
      s.style.opacity = String(clamp(1 - ad * 1.15, 0, 1));
      if (reduced) {
        s.style.transform = 'none';
        cols[i].style.filter = 'none';
      } else {
        s.style.transform =
          'translateX(' + (dir * d * 55) + '%) translateY(' + (d * 18) + '%) ' +
          'rotateY(' + (dir * -a * 62) + 'deg) rotateX(' + (-a * 24) + 'deg) ' +
          'translateZ(' + (-ad * 160) + 'px)';
        /* Light blur, capped low. It goes on the content column, not the slide:
           slides are full-viewport, and a blur costs by the area it covers. */
        cols[i].style.filter = ad > 0.04 ? 'blur(' + Math.min(ad * 2.2, 2.4).toFixed(2) + 'px)' : 'none';
      }
    }
    const act = clamp(Math.round(idx), 0, N - 1);
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === act);
    if (hint) hint.style.opacity = p < 0.02 ? '1' : '0';
  }

  let raf = 0;
  const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; run(); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  if (lenis) lenis.on('scroll', onScroll);
  run();
  setTimeout(run, 400);

  /* Let What We Do rise into the empty space under the last stat when the
     reel releases, instead of scrolling past most of an empty screen. The CSS
     fallback (phones) is half a screen; here it's measured, so a tall stat on
     a short screen never gets covered. */
  const nums = track.closest('.nums');
  const pin = track.querySelector('.nums-pin');
  const lastCol = cols[N - 1];
  function fitTail() {
    if (!nums || !pin || !lastCol) return;
    const H = pin.clientHeight;
    const bottom = lastCol.offsetTop + lastCol.offsetHeight; /* layout box, ignores the reel transforms */
    const m = -Math.round(clamp(H - bottom - 24, 0, H / 2)) + 'px';
    if (nums.style.marginBottom !== m) {
      nums.style.marginBottom = m;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
  }
  fitTail();
  addEventListener('resize', fitTail);
  addEventListener('load', fitTail);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTail);
})();

/* ---------- Numbers: lazy-load the collage background image ---------- */
(function initNumsImage() {
  const el = document.querySelector('.nums-mask-img');
  if (!el) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      el.classList.add('is-loaded');
      io.disconnect();
    });
  }, { rootMargin: '100px 0px' });
  io.observe(el);
})();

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

