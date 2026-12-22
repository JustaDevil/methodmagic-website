/* Haze look: layers for haze.css. Builds them the first time the look is
   turned on: the tall photograph behind the page (panned with the scroll), the
   hero's sky and the front of its cloud, a slow fog and the film grain. */
(function initHaze() {
  const html = document.documentElement, page = document.querySelector('.site-bg'), hq = document.querySelector('.hq');
  if (!page) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const add = (parent, cls, before) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); parent.insertBefore(d, before || null); return d; };
  let pan = null;

  function seeded(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  // film grain: soft light and dark specks, a little clumped, as a tile
  function grain() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), r = Math.random, n = Float32Array.from({ length: N * N }, () => r() + r() + r() - 1.5);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const at = (a, b) => n[((b + N) % N) * N + ((a + N) % N)];
      const v = at(i, j) * 0.6 + (at(i + 1, j) + at(i, j + 1) + at(i - 1, j) + at(i, j - 1)) * 0.22, k = (j * N + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v > 0 ? 255 : 0;
      img.data[k + 3] = Math.min(190, Math.abs(v) * 260);
    }
    x.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  // fog: four octaves of smooth noise that wrap at the edges, as white with soft alpha
  function fog() {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), r = seeded(23), sum = new Float32Array(N * N);
    [[3, 0.5], [6, 0.27], [12, 0.15], [24, 0.08]].forEach(([g, amp]) => {
      const lat = Array.from({ length: g * g }, r), s = t => t * t * (3 - 2 * t);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const u = i / N * g, v = j / N * g, a = Math.floor(u), b = Math.floor(v), fu = s(u - a), fv = s(v - b);
        const L = (p, q) => lat[(q % g) * g + (p % g)];
        sum[j * N + i] += amp * ((L(a, b) * (1 - fu) + L(a + 1, b) * fu) * (1 - fv) + (L(a, b + 1) * (1 - fu) + L(a + 1, b + 1) * fu) * fv);
      }
    });
    for (let k = 0; k < N * N; k++) { img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = 226; img.data[k * 4 + 3] = Math.max(0, Math.min(1, (sum[k] - 0.46) * 2.6)) * 120; }
    x.putImageData(img, 0, 0);
    return c.toDataURL();
  }

  const on = () => html.dataset.bg === 'haze' || html.dataset.heroSky === 'haze';
  function build() {
    if (pan) return;
    html.style.setProperty('--haze-grain', 'url(' + grain() + ')');
    html.style.setProperty('--haze-fog', 'url(' + fog() + ')');
    pan = add(page, 'haze-page'); add(page, 'haze-grain');
    if (hq) {
      add(hq, 'haze-sky', hq.firstChild);
      const copy = hq.querySelector('.hq-copy');
      add(hq, 'haze-front', copy); add(hq, 'haze-fog', copy); add(hq, 'haze-grain', copy);
      new IntersectionObserver(([e]) => html.classList.toggle('haze-past', !e.isIntersecting)).observe(hq);
    }
  }
  /* the hero photograph fills the hero with its cloud top just above where the
     questions surface (--hq-t); stacked layouts use the upright photograph */
  function size() {
    if (!hq) return;
    const w = hq.clientWidth, h = hq.clientHeight, t = parseFloat(hq.style.getPropertyValue('--hq-t')) || h * 0.64, tall = w < 1100;
    html.style.setProperty('--haze-img', 'url("assets/bg/haze/hero' + (tall ? '-tall' : '') + '.webp")');
    html.style.setProperty('--haze-w', Math.round(tall ? Math.max(w, h / 1.5, t / 0.66 / 1.5) : Math.max(w, h * 1.5, t / 0.5 * 1.5)) + 'px');
  }
  let frame = 0;
  function move() {
    frame = 0;
    if (!pan || html.dataset.bg !== 'haze') return;
    const hero = hq ? hq.offsetHeight * 0.5 : 0, end = html.scrollHeight - innerHeight;
    const p = reduced ? 0.5 : Math.max(0, Math.min(1, (scrollY - hero) / Math.max(1, end - hero)));
    pan.style.transform = 'translate3d(0,' + (-p * (pan.offsetHeight * 0.94 - innerHeight)).toFixed(1) + 'px,0)';
  }
  const ask = () => { if (!frame) frame = requestAnimationFrame(move); };
  const refresh = () => { if (!on()) return; build(); size(); ask(); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', refresh);
  addEventListener('bgchange', refresh);
  addEventListener('herochange', refresh);
  refresh();
})();
