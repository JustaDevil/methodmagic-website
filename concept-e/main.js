// Concept E: one clock. Scroll progress through the stage turns the box from front to back.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = document.querySelector('[data-stage]');
  const box = document.querySelector('[data-box]');
  const front = document.querySelector('[data-panel="front"]');
  const back = document.querySelector('[data-panel="back"]');
  const to = document.querySelector('[data-count]');
  const bar = document.querySelector('[data-bar]');
  const links = [...document.querySelectorAll('.bar__nav a')];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const span = (p, a, b) => clamp((p - a) / (b - a));

  let backShown = false, cur = null;
  const spy = ['contents', 'specs', 'clients', 'talk'].map(id => document.getElementById(id));
  let px = 0, py = 0, tx = 0, ty = 0, lastY = scrollY, visible = true, lastShown = '';

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = (e.clientX / innerWidth - .5) * 2;
    ty = (e.clientY / innerHeight - .5) * 2;
  }, { passive: true });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);

  function frame(t) {
    const y = scrollY;
    // header: solid off the top, steps aside on the way down
    bar.classList.toggle('is-solid', y > 40);
    bar.classList.toggle('is-hidden', y > lastY + 2 && y > 400 && !bar.classList.contains('is-open'));
    if (y < lastY - 2) bar.classList.remove('is-hidden');
    lastY = y;

    if (visible && !reduce.matches) {
      const r = stage.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      const turn = ease(span(p, .08, .5));
      px += (tx - px) * .06; py += (ty - py) * .06;
      const idle = Math.sin(t / 1400) * 3;
      const ry = -28 + turn * 180 + idle + px * 8;
      const rx = 6 - py * 5 + Math.sin(t / 1900) * 1.2;
      box.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      box.style.setProperty('--rx', rx.toFixed(2) + 'deg');

      const fo = 1 - span(p, .14, .28), bo = span(p, .3, .44);
      front.style.opacity = fo; front.style.translate = `0 ${(-24 * (1 - fo)).toFixed(1)}px`;
      front.style.visibility = fo < .02 ? 'hidden' : 'visible';
      back.style.opacity = bo; back.style.translate = `0 ${(24 * (1 - bo)).toFixed(1)}px`;
      back.style.visibility = bo < .02 ? 'hidden' : 'visible';
      const n = Math.round(2 + 20 * span(p, .34, .56)) + '%';
      if (n !== lastShown) { to.textContent = n; lastShown = n; }
      backShown = bo > .5;
    }
    // scrollspy: the section whose top has crossed 40% of the viewport
    let id = backShown && stage.getBoundingClientRect().bottom > innerHeight * .4 ? 'back' : null;
    for (const el of spy) if (el.getBoundingClientRect().top < innerHeight * .4) id = el.id;
    if (id === 'talk') id = null;
    if (id !== cur) { cur = id; links.forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // reveals
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  // mobile menu
  const menu = document.querySelector('.bar__menu');
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', open); bar.classList.toggle('is-open', open);
  });
  links.forEach(a => a.addEventListener('click', () => { menu?.setAttribute('aria-expanded', 'false'); bar.classList.remove('is-open'); }));

  // "Turn the box over" jumps to the point where the back is showing
  document.querySelectorAll('a[href="#back"]').forEach(a => a.addEventListener('click', e => {
    if (reduce.matches) return;
    e.preventDefault();
    const top = stage.offsetTop + (stage.offsetHeight - innerHeight) * .6;
    scrollTo({ top, behavior: 'smooth' });
    back.setAttribute('tabindex', '-1');
    setTimeout(() => back.focus({ preventScroll: true }), 900);
  }));
})();
