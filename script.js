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

  /* Phones and narrow windows: let What We Do rise into the empty space under
     the last stat when the reel releases. The CSS fallback is half a screen;
     here it's measured, so a tall stat on a short screen never gets covered. */
  const nums = track.closest('.nums');
  const pin = track.querySelector('.nums-pin');
  const lastCol = cols[N - 1];
  function fitTail() {
    if (!nums || !pin || !lastCol) return;
    let m = '';
    if (innerWidth <= 900) {
      const H = pin.clientHeight;
      const bottom = lastCol.offsetTop + lastCol.offsetHeight; /* layout box, ignores the reel transforms */
      m = -Math.round(clamp(H - bottom - 24, 0, H / 2)) + 'px';
    }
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

/* ---------- What We Do: active-segment tracking ---------- */
(function initWWD() {
  const section = document.querySelector('.wwd');
  if (!section) return;
  const segs = [...section.querySelectorAll('[data-seg]')];
  const anims = [...section.querySelectorAll('[data-anim]')];
  const caption = section.querySelector('.wwd-caption');
  const N = segs.length;
  if (!N) return;

  const titles = segs.map((s) => s.querySelector('.wwd-title').textContent);
  const kicker = section.querySelector('.wwd-kicker');
  let active = -1;

  function setActive(i) {
    if (i === active) return;
    active = i;
    for (let k = 0; k < N; k++) segs[k].classList.toggle('active', k === i);
    for (let k = 0; k < anims.length; k++) anims[k].classList.toggle('active', k === i);
    if (caption) caption.textContent = titles[i] || '';
  }

  let raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const mid = innerHeight / 2;
      let best = -1, bestD = Infinity;
      for (let k = 0; k < N; k++) {
        const r = segs[k].getBoundingClientRect();
        const d = Math.abs((r.top + r.height / 2) - mid);
        if (d < bestD) { bestD = d; best = k; }
      }
      if (best >= 0) setActive(best);
      // Pinned once the label sits below where it would be in normal flow
      // (first thing in the section, right after its top padding)
      if (kicker) {
        const natural = section.getBoundingClientRect().top + parseFloat(getComputedStyle(section).paddingTop);
        kicker.classList.toggle('is-stuck', kicker.getBoundingClientRect().top > natural + 1);
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  if (lenis) lenis.on('scroll', onScroll);
  setActive(0);
  onScroll();
  setTimeout(onScroll, 500);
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

