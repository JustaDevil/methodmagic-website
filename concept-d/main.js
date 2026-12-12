// Concept D "The Capsule". One clock: a single requestAnimationFrame loop reads scroll once per frame
// and drives every scroll-linked visual (hero aperture, meter, world shutters, bar).
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const TINTS = { ef: '#f2b12e', heat: '#9fd0ea', nh: '#b9f06b', cbp: '#ef5a3c' };
  const ORDER = ['ef', 'heat', 'nh', 'cbp'];

  // ---------- hero worlds ----------
  const stage = document.querySelector('[data-stage]');
  const pin = stage.querySelector('.stage-pin');
  const capsule = stage.querySelector('[data-capsule]');
  const aperture = stage.querySelector('[data-aperture]');
  const picks = [...stage.querySelectorAll('[data-pick]')];
  let current = 'ef';
  let cycling = false; // no auto-advance: the reader picks the world
  let cycles = 0;
  let lastSwap = performance.now();

  function loadHeroArt() {
    aperture.querySelectorAll('source[data-srcset]').forEach((s) => { s.srcset = s.dataset.srcset; s.removeAttribute('data-srcset'); });
    aperture.querySelectorAll('img[data-src]').forEach((img) => {
      img.srcset = img.dataset.srcset; img.src = img.dataset.src;
      img.removeAttribute('data-src'); img.removeAttribute('data-srcset');
    });
  }
  if (document.readyState === 'complete') setTimeout(loadHeroArt, 300);
  else addEventListener('load', () => setTimeout(loadHeroArt, 300), { once: true });

  function setWorld(id) {
    if (id === current) return;
    loadHeroArt();
    current = id;
    stage.querySelectorAll('[data-world-art]').forEach((el) => el.classList.toggle('is-on', el.dataset.worldArt === id));
    stage.querySelectorAll('[data-world-cap]').forEach((el) => el.classList.toggle('is-on', el.dataset.worldCap === id));
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === id)));
    root.style.setProperty('--tint', TINTS[id]);
  }
  picks.forEach((b) => b.addEventListener('click', () => { cycling = false; setWorld(b.dataset.pick); }));
  // Stop the idle cycle for anyone reading or pointing at the capsule (WCAG 2.2.2).
  const capCol = stage.querySelector('.capsule-col');
  ['pointerenter', 'focusin'].forEach((ev) => capCol.addEventListener(ev, () => { cycling = false; }));
  root.style.setProperty('--tint', TINTS[current]);

  // ---------- measure ----------
  let vw = 0, vh = 0, stageTop = 0, stageRange = 1, cap = null;
  const shutters = [...document.querySelectorAll('[data-shutter]')];
  let shutterTops = [];
  const worlds = [...document.querySelectorAll('.world')];
  const frames = worlds.map((w) => w.querySelector('.world-frame'));
  const bodies = worlds.map((w) => w.querySelector('.world-body'));
  let worldTops = [], worldRanges = [];
  function measure() {
    vw = innerWidth; vh = innerHeight;
    const y = scrollY;
    const sr = stage.getBoundingClientRect();
    stageTop = sr.top + y;
    stageRange = Math.max(1, stage.offsetHeight - pin.offsetHeight);
    const pr = pin.getBoundingClientRect();
    const cr = capsule.getBoundingClientRect();
    cap = { t: cr.top - pr.top, l: cr.left - pr.left, r: pr.right - cr.right, b: pr.bottom - cr.bottom };
    shutterTops = shutters.map((el) => el.parentElement.getBoundingClientRect().top + y);
    worldTops = worlds.map((w) => w.getBoundingClientRect().top + y);
    worldRanges = worlds.map((w) => Math.max(1, w.offsetHeight - vh));
    lastY = -1;
  }

  // ---------- bar ----------
  const bar = document.querySelector('[data-bar]');
  const menu = document.querySelector('[data-menu]');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    bar.classList.toggle('is-open', open);
  });
  bar.querySelectorAll('.bar-list a').forEach((a) => a.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false'); bar.classList.remove('is-open');
  }));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bar.classList.contains('is-open')) { menu.click(); menu.focus(); }
  });
  bar.addEventListener('focusin', () => bar.classList.remove('is-hidden'));

  // current section in the nav
  const navLinks = [...bar.querySelectorAll('.bar-list a')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${en.target.id}`)));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['worlds', 'results', 'services', 'why', 'clients', 'contact'].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });

  // the page accent (bar links, buttons) follows the world on screen
  const worldIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.dataset.world || current;
      root.style.setProperty('--tint', TINTS[id]);
    });
  }, { rootMargin: '-50% 0px -49% 0px' });
  document.querySelectorAll('[data-world]').forEach((w) => worldIO.observe(w));
  worldIO.observe(stage);

  // ---------- screenshot swaps ----------
  document.querySelectorAll('.world').forEach((world) => {
    const img = world.querySelector('[data-shot]');
    const buttons = [...world.querySelectorAll('.shot')];
    buttons.forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const swap = () => {
        img.srcset = b.dataset.srcset; img.src = b.dataset.src; img.alt = b.dataset.alt;
        const done = () => img.classList.remove('is-swapping');
        if (img.complete) requestAnimationFrame(done); else img.addEventListener('load', done, { once: true });
      };
      if (reduce.matches) { swap(); return; }
      img.classList.add('is-swapping');
      setTimeout(swap, 260);
    }));
  });

  // ---------- the clock ----------
  let lastY = -1;
  let lastBarY = 0;
  function frame(now) {
    const y = scrollY;
    const motion = !reduce.matches;

    if (cycling && motion && y < 40 && now - lastSwap > 4200) {
      lastSwap = now;
      const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
      if (next === 'ef') cycles += 1;
      if (cycles >= 2) cycling = false; else setWorld(next);
    }

    if (y !== lastY) {
      // hero aperture
      if (motion && cap) {
        const p = clamp((y - stageTop) / stageRange);
        const e = ease(clamp(p / 0.62));
        const k = 1 - e;
        stage.style.setProperty('--p', p.toFixed(4));
        stage.style.setProperty('--lab', e < 0.04 || e > 0.96 ? '1' : '0');
        aperture.style.setProperty('--ct', `${(cap.t * k).toFixed(1)}px`);
        aperture.style.setProperty('--cr', `${(cap.r * k).toFixed(1)}px`);
        aperture.style.setProperty('--cb', `${(cap.b * k).toFixed(1)}px`);
        aperture.style.setProperty('--cl', `${(cap.l * k).toFixed(1)}px`);
        aperture.style.setProperty('--crad', `${(6 * k).toFixed(1)}px`);
        if (p > 0.02) cycling = false;

        // each world: capsule at the door, opening as its pinned frame holds the screen
        for (let i = 0; i < worlds.length; i++) {
          const q = clamp((y - worldTops[i] + vh * 0.15) / (worldRanges[i] * 0.7));
          const s = (1 - ease(q)).toFixed(4);
          frames[i].style.setProperty('--s', s);
          bodies[i].style.setProperty('--s', s);
          worlds[i].querySelector('.world-door').style.setProperty('--s', s);
        }
        // contact shutter: open as each frame rises into view
        for (let i = 0; i < shutters.length; i++) {
          const top = shutterTops[i] - y;
          const s = clamp((top - vh * 0.35) / (vh * 0.6));
          shutters[i].style.setProperty('--s', s.toFixed(4));
        }
      }
      // bar steps aside on the way down, returns on the way up
      if (Math.abs(y - lastBarY) > 6) {
        bar.classList.toggle('is-hidden', y > lastBarY && y > vh * 0.5 && !bar.classList.contains('is-open'));
        lastBarY = y;
      }
      lastY = y;
    }
    requestAnimationFrame(frame);
  }

  function applyReduced() {
    if (reduce.matches) {
      cycling = false;
      stage.style.setProperty('--p', '0');
      shutters.forEach((s) => s.style.setProperty('--s', '0'));
      frames.forEach((f) => f.style.setProperty('--s', '0'));
      bodies.forEach((f) => f.style.setProperty('--s', '0'));
    }
  }
  reduce.addEventListener('change', () => { measure(); applyReduced(); });

  measure();
  applyReduced();
  addEventListener('resize', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener('load', measure);
  requestAnimationFrame(frame);
})();
