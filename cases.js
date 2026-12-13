/* Selected work (case studies)
   - Homepage: a sideways row of game cards; the arrows and a mouse drag move
     it card by card (touch and trackpads scroll it natively).
   - Each art resolves out of 16-bit blocks once as it comes into view, the
     same crisp pixels as the dawn behind the page (no motion when reduced).
   - Case pages: the result is drawn as a 16-bit stepped line over the art,
     with a Bayer-dithered fill and the campaign beats marked on it. */
(function initWork() {
  /* The homepage section, or a case page's result block ([data-cases]) */
  const section = document.getElementById('work') || document.querySelector('[data-cases]');
  if (!section) return;
  const cases = [...section.querySelectorAll('[data-case]')];
  const N = cases.length;
  if (!N) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  stackMode();

  let rz = 0;
  addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => charts.forEach((ch) => drawChart(ch, ch.progress)), 150);
  });

  /* ---------- The row: arrows and mouse drag ---------- */

  const row = document.getElementById('workRow');
  const prev = section.querySelector('[data-work-prev]');
  const next = section.querySelector('[data-work-next]');
  if (row) {
    const stepSize = () => {
      const card = row.querySelector('.case');
      return card ? card.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 0) : row.clientWidth;
    };
    const go = (dir) => row.scrollBy({ left: dir * stepSize(), behavior: reduced ? 'auto' : 'smooth' });
    if (prev) prev.addEventListener('click', () => go(-1));
    if (next) next.addEventListener('click', () => go(1));
    const sync = () => {
      const max = row.scrollWidth - row.clientWidth - 2;
      if (prev) prev.disabled = row.scrollLeft <= 2;
      if (next) next.disabled = row.scrollLeft >= max;
    };
    row.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    sync();
    row.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });

    /* Mouse drag; a drag of more than a few pixels never counts as a click */
    let down = false, startX = 0, startLeft = 0, moved = false;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6) { moved = true; row.classList.add('is-dragging'); }
      if (moved) row.scrollLeft = startLeft - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (moved) {
        row.classList.remove('is-dragging');
        const w = stepSize();
        row.scrollTo({ left: Math.round(row.scrollLeft / w) * w, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
    row.addEventListener('click', (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    row.addEventListener('dragstart', (e) => e.preventDefault());
  }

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
