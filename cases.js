/* Selected work (case studies)
   - Each case draws its result as a 16-bit stepped line over the art, with a
     Bayer-dithered fill, in the same crisp pixels as the dawn behind the page.
   - Wide screens with motion: the section pins for one screen per case and the
     art changes through a pixel dissolve (the old art breaks into blocks, the
     new one resolves out of them). The index on the left follows the scroll
     and jumps to a case on click.
   - Phones and reduced motion: a plain stack; each art resolves once as it
     enters (no motion at all when reduced). */
(function initWork() {
  /* The homepage section, or a case page's result block ([data-cases]) */
  const section = document.getElementById('work') || document.querySelector('[data-cases]');
  if (!section) return;
  const track = document.getElementById('workTrack');
  const cases = [...section.querySelectorAll('[data-case]')];
  const buttons = [...section.querySelectorAll('[data-case-go]')];
  const nowEl = document.getElementById('workNow');
  const side = document.getElementById('workSide');
  const N = cases.length;
  if (!N) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 1024px) and (min-height: 640px)');
  const smooth = () => (typeof lenis !== 'undefined' && lenis) ? lenis : null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---------- Result chart ---------- */

  const charts = cases.map((c) => {
    let data = { pts: [], ev: [] };
    try { data = JSON.parse(c.dataset.chart || '{}'); } catch (e) {}
    const art = c.querySelector('.case-art');
    const canvas = c.querySelector('.case-chart');
    const labels = (data.ev || []).map(([i, text]) => {
      const el = document.createElement('span');
      el.className = 'case-ev';
      el.textContent = text;
      el.setAttribute('aria-hidden', 'true');
      art.appendChild(el);
      return { i, el };
    });
    if (data.unit) {
      const u = document.createElement('span');
      u.className = 'case-unit';
      u.textContent = data.unit;
      u.setAttribute('aria-hidden', 'true');
      art.appendChild(u);
    }
    return { c, art, canvas, data, labels, progress: 0, anim: 0 };
  });

  function pixelSize() { return innerWidth < 640 ? 3 : 4; }

  function drawChart(ch, prog) {
    ch.progress = prog;
    const cv = ch.canvas;
    if (!cv) return;
    const px = pixelSize();
    const cssW = cv.clientWidth, cssH = cv.clientHeight;
    if (!cssW || !cssH) return;
    const W = Math.max(8, Math.round(cssW / px));
    const H = Math.max(8, Math.round(cssH / px));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d');
    g.clearRect(0, 0, W, H);

    const pts = ch.data.pts || [];
    const n = pts.length;
    if (n < 2) return;
    const max = ch.data.max || Math.max(...pts);
    const x0 = Math.round(W * 0.03), x1 = Math.round(W * 0.97);
    const yTop = Math.round(H * 0.22), yBot = H - Math.max(3, Math.round(H * 0.1));
    const step = ch.data.kind === 'step';
    const xAt = (i) => x0 + (x1 - x0) * (i / (n - 1));
    const yAt = (v) => Math.round(yBot - (yBot - yTop) * (v / max));

    function valueAt(x) {
      const t = clamp((x - x0) / (x1 - x0), 0, 1) * (n - 1);
      const i = Math.min(n - 2, Math.floor(t));
      if (step) return pts[Math.round(t)];
      const f = t - i;
      return pts[i] + (pts[i + 1] - pts[i]) * f;
    }

    const xEnd = Math.round(x0 + (x1 - x0) * clamp(prog, 0, 1));

    /* dithered fill under the line: denser near the line */
    g.fillStyle = 'rgba(7, 91, 255, 0.55)';
    for (let x = x0; x <= xEnd; x++) {
      const y = yAt(valueAt(x));
      for (let yy = y + 1; yy <= yBot; yy++) {
        const d = (yy - y) / Math.max(1, yBot - y);
        const thr = 15 * (1 - d) * 0.75;
        if (BAYER[(yy & 3) * 4 + (x & 3)] < thr) g.fillRect(x, yy, 1, 1);
      }
    }

    /* baseline */
    g.fillStyle = 'rgba(238, 239, 245, 0.22)';
    for (let x = x0; x <= x1; x += 2) g.fillRect(x, yBot + 1, 1, 1);

    /* the line, stepped: fill the vertical gap between columns */
    g.fillStyle = '#6FA0FF';
    let prev = null;
    for (let x = x0; x <= xEnd; x++) {
      const y = yAt(valueAt(x));
      if (prev !== null && Math.abs(y - prev) > 1) {
        const a = Math.min(y, prev), b = Math.max(y, prev);
        g.fillRect(x, a, 1, b - a + 1);
      }
      g.fillRect(x, y, 1, 1);
      g.fillRect(x, y + 1, 1, 1);
      prev = y;
    }

    /* event markers */
    for (const lb of ch.labels) {
      const lx = Math.round(xAt(lb.i));
      const ly = yAt(pts[lb.i]);
      const on = lx <= xEnd;
      lb.el.classList.toggle('on', on);
      const artH = ch.art.clientHeight;
      const top = (artH - cssH) + ly * (cssH / H);
      lb.el.style.left = ((lx + 0.5) * (cssW / W)) + 'px';
      lb.el.style.top = top + 'px';
      const fx = lx / W;
      lb.el.dataset.edge = fx < 0.12 ? 'start' : fx > 0.85 ? 'end' : '';
      if (!on) continue;
      g.fillStyle = '#0B0C12';
      g.fillRect(lx - 2, ly - 2, 5, 5);
      g.fillStyle = '#EEEFF5';
      g.fillRect(lx - 1, ly - 1, 3, 3);
      g.fillStyle = 'rgba(238, 239, 245, 0.35)';
      for (let yy = ly + 3; yy <= yBot; yy += 2) g.fillRect(lx, yy, 1, 1);
    }

    /* the head of the line */
    if (prog > 0) {
      const hy = yAt(valueAt(xEnd));
      g.fillStyle = '#EEEFF5';
      g.fillRect(xEnd - 1, hy - 1, 3, 3);
    }
  }

  function playChart(ch, delay) {
    cancelAnimationFrame(ch.anim);
    if (reduced) { drawChart(ch, 1); return; }
    drawChart(ch, 0);
    const start = performance.now() + (delay || 0);
    const dur = 1300;
    const tick = (now) => {
      const t = clamp((now - start) / dur, 0, 1);
      drawChart(ch, ease(t));
      if (t < 1) ch.anim = requestAnimationFrame(tick);
    };
    ch.anim = requestAnimationFrame(tick);
  }

  /* ---------- Pixel dissolve ---------- */

  function whenLoaded(img) {
    if (!img) return Promise.resolve();
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return new Promise((res) => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
      setTimeout(res, 2500);
    });
  }

  /* source rect for object-fit: cover with the image's object-position */
  function coverRect(img, W, H) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const s = Math.max(W / iw, H / ih);
    const sw = W / s, sh = H / s;
    const pos = (getComputedStyle(img).objectPosition || '50% 50%').split(' ');
    const px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || '50') / 100;
    return [(iw - sw) * (isNaN(px) ? 0.5 : px), (ih - sh) * (isNaN(py) ? 0.5 : py), sw, sh];
  }

  const small = document.createElement('canvas');
  const sg = small.getContext('2d');

  function drawBlocks(g, img, W, H, b) {
    const w = Math.max(1, Math.ceil(W / b)), h = Math.max(1, Math.ceil(H / b));
    small.width = w; small.height = h;
    sg.imageSmoothingEnabled = true;
    const r = coverRect(img, W, H);
    sg.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, w, h);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    g.drawImage(small, 0, 0, w, h, 0, 0, w * b, h * b);
  }

  const OUT = [3, 6, 12, 24, 48];
  const IN = [64, 40, 24, 12, 6, 3];

  function dissolve(art, fromImg, toImg) {
    if (art._dissolve) art._dissolve.cancel();
    const cv = document.createElement('canvas');
    cv.className = 'case-dissolve';
    cv.setAttribute('aria-hidden', 'true');
    const W = Math.max(1, Math.round(art.clientWidth));
    const H = Math.max(1, Math.round(art.clientHeight));
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#11131B';
    g.fillRect(0, 0, W, H);
    art.appendChild(cv);

    let dead = false, timer = 0;
    const job = { cancel() { dead = true; clearTimeout(timer); cv.remove(); } };
    art._dissolve = job;

    const frames = [];
    if (fromImg && fromImg.naturalWidth) OUT.forEach((b) => frames.push([fromImg, b]));
    IN.forEach((b) => frames.push([toImg, b]));

    return Promise.all([whenLoaded(fromImg), whenLoaded(toImg)]).then(() => new Promise((res) => {
      let i = 0;
      const next = () => {
        if (dead) return res();
        if (i >= frames.length) {
          cv.style.transition = 'opacity 160ms linear';
          cv.style.opacity = '0';
          timer = setTimeout(() => { cv.remove(); if (art._dissolve === job) art._dissolve = null; res(); }, 170);
          return;
        }
        const [img, b] = frames[i++];
        if (img.naturalWidth) drawBlocks(g, img, W, H, b);
        timer = setTimeout(next, 55);
      };
      next();
    }));
  }

  /* ---------- Pinned stage ---------- */

  let pinned = false;
  let active = 0;
  let started = false;

  function setButtons(i) {
    buttons.forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    if (nowEl) nowEl.textContent = String(i + 1).padStart(2, '0');
  }

  function show(i, from) {
    const c = cases[i];
    const ch = charts[i];
    const prevImg = from != null ? cases[from].querySelector('.case-art img') : null;
    cases.forEach((el, k) => {
      el.classList.toggle('is-active', k === i);
      if (k !== i) { el.classList.remove('is-shown'); cancelAnimationFrame(charts[k].anim); }
    });
    setButtons(i);
    const res = c.querySelector('.cl-result');
    if (side && res) {
      side.classList.remove('on');
      setTimeout(() => { side.innerHTML = res.innerHTML; side.classList.add('on'); }, from != null ? 220 : 80);
    }
    drawChart(ch, 0);
    ch.labels.forEach((l) => l.el.classList.remove('on'));
    const img = c.querySelector('.case-art img');
    if (img) img.loading = 'eager';
    setTimeout(() => c.classList.add('is-shown'), from != null ? 260 : 120);
    dissolve(ch.art, prevImg, img).then(() => { if (active === i) playChart(ch, 0); });
  }

  function trackProgress() {
    const r = track.getBoundingClientRect();
    const max = r.height - innerHeight;
    return max > 0 ? clamp(-r.top / max, 0, 1) : 0;
  }

  function onScroll() {
    if (!pinned) return;
    const r = track.getBoundingClientRect();
    if (!started && r.top < innerHeight * 0.55 && r.bottom > 0) {
      started = true;
      show(active, null);
    }
    const i = clamp(Math.floor(trackProgress() * N * 0.9999), 0, N - 1);
    if (i !== active) {
      const from = active;
      active = i;
      if (started) show(i, from); else setButtons(i);
    }
  }

  function goTo(i) {
    const r = track.getBoundingClientRect();
    const top = r.top + scrollY;
    const max = r.height - innerHeight;
    const y = top + max * ((i + 0.08) / N);
    const l = smooth();
    if (l) l.scrollTo(y, { duration: 1.1 });
    else scrollTo({ top: y, behavior: 'smooth' });
  }

  buttons.forEach((b) => b.addEventListener('click', () => goTo(+b.dataset.caseGo)));

  /* ---------- Stacked (phones, reduced motion) ---------- */

  let io = null;
  function stackMode() {
    cases.forEach((c) => c.classList.add('is-active', 'is-shown'));
    if (reduced || !('IntersectionObserver' in window)) {
      charts.forEach((ch) => drawChart(ch, 1));
      return;
    }
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const ch = charts.find((x) => x.art === en.target);
        const img = en.target.querySelector('img');
        dissolve(en.target, null, img).then(() => playChart(ch, 0));
      });
    }, { threshold: 0.35 });
    charts.forEach((ch) => { drawChart(ch, 0); io.observe(ch.art); });
  }

  function setMode() {
    const want = !reduced && wide.matches && !!track;
    if (want === pinned && (pinned || io || reduced)) return;
    pinned = want;
    section.classList.toggle('is-pinned', pinned);
    section.style.setProperty('--cases', N);
    if (pinned) {
      if (io) { io.disconnect(); io = null; }
      cases.forEach((c) => c.classList.remove('is-shown'));
      active = clamp(Math.floor(trackProgress() * N * 0.9999), 0, N - 1);
      cases.forEach((c, k) => c.classList.toggle('is-active', k === active));
      setButtons(active);
      started = false;
      onScroll();
    } else {
      stackMode();
    }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  let raf = 0;
  const queue = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; onScroll(); }); };
  addEventListener('scroll', queue, { passive: true });
  const l = smooth();
  if (l) l.on('scroll', queue);

  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      setMode();
      charts.forEach((ch) => drawChart(ch, ch.progress));
    }, 150);
  });

  setMode();

  /* On the homepage the art opens its case page too */
  cases.forEach((c) => {
    const more = c.querySelector('.case-more');
    const art = c.querySelector('.case-art');
    if (!more || !art) return;
    art.classList.add('is-link');
    art.addEventListener('click', () => { location.href = more.href; });
  });

  /* Scrollspy for the Work link (the main spy in script.js lists its own ids) */
  const navLink = document.querySelector('#siteNav a[href="#work"]');
  if (navLink && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        document.querySelectorAll('#siteNav a').forEach((a) => a.classList.remove('active'));
        navLink.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' }).observe(section);
  }
})();
