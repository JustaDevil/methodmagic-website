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
  const OPTS = ['now', 'roll', 'pixels', 'ledger'];
  const LABEL = { now: 'Now', roll: 'A Roll', pixels: 'B Pixels', ledger: 'C Ledger' };
  const SECTION = { now: '.nums', roll: '.nx-roll', pixels: '.nx-pix', ledger: '.nx-ledger' };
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

  /* ======================================================================
     A — Roll
     ====================================================================== */
  function initRoll() {
    const track = document.getElementById('rollTrack');
    const fig = document.getElementById('rollFig');
    const capsEl = document.getElementById('rollCaps');
    const prog = document.getElementById('rollProgress');
    const arts = [...track.querySelectorAll('.roll-art-item')];
    const collage = track.querySelector('.roll-collage');
    if (collage) collage.classList.add('is-loaded');

    prog.innerHTML = STATS.map(() => '<i></i>').join('');
    const segs = [...prog.children];
    const caps = STATS.map((s) => {
      const p = document.createElement('p');
      p.className = 'roll-cap';
      p.innerHTML = s.cap.split(' ').map((w) => '<span class="w">' + w + '</span>').join(' ');
      capsEl.appendChild(p);
      return [...p.children];
    });

    const H = 1.12; // em per drum cell
    const meter = document.createElement('span');
    meter.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
    fig.appendChild(meter);
    const wCache = {};
    const widthOf = (ch) => {
      if (!ch) return 0;
      const k = ch + '|' + getComputedStyle(fig).fontSize;
      if (!(k in wCache)) { meter.textContent = ch; wCache[k] = meter.getBoundingClientRect().width; }
      return wCache[k];
    };
    const cell = (ch) => '<b' + (ch === '→' ? ' style="color:var(--ink-3)"' : '') + '>' + (ch === ' ' || !ch ? '&nbsp;' : ch) + '</b>';
    const DIG = '0123456789';
    const filler = () => DIG[Math.floor(Math.random() * 10)];

    let cols = [];
    let cur = -1;
    let running = [];

    function makeCol() {
      const el = document.createElement('span');
      el.className = 'roll-col';
      el.style.width = '0px';
      const strip = document.createElement('span');
      strip.className = 'roll-strip';
      el.appendChild(strip);
      fig.insertBefore(el, meter);
      return { el, strip, ch: '' };
    }

    function settle() {
      running.forEach((a) => a.finish());
      running = [];
    }

    function setFig(i, dir) {
      settle();
      const target = [...STATS[i].t];
      while (cols.length < target.length) cols.push(makeCol());
      const instant = reduced || cur < 0;
      cols.forEach((c, j) => {
        const to = target[j] || '';
        const from = c.ch;
        const w0 = widthOf(from), w1 = widthOf(to);
        c.ch = to;
        if (instant) {
          c.strip.innerHTML = cell(to);
          c.strip.style.transform = '';
          c.el.style.width = w1 + 'px';
          return;
        }
        const k = 3 + j * 2;
        const seq = [from];
        for (let n = 0; n < k; n++) seq.push(filler());
        seq.push(to);
        if (dir < 0) seq.reverse();
        c.strip.innerHTML = seq.map(cell).join('');
        const end = -(seq.length - 1) * H;
        const dur = 640 + j * 70;
        const delay = j * 35;
        const ease = 'cubic-bezier(0.2, 1.08, 0.32, 1)';
        const a = c.strip.animate(
          [{ transform: 'translateY(' + (dir > 0 ? 0 : end) + 'em)' }, { transform: 'translateY(' + (dir > 0 ? end : 0) + 'em)' }],
          { duration: dur, delay, easing: ease, fill: 'forwards' }
        );
        const b = c.el.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: dur * 0.8, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
        running.push(a, b);
        a.onfinish = () => {
          a.cancel();
          c.strip.innerHTML = cell(c.ch);
          c.strip.style.transform = '';
        };
        b.onfinish = () => { b.cancel(); c.el.style.width = w1 + 'px'; };
      });
    }

    function setCap(i) {
      caps.forEach((ws, n) => {
        if (n === i) {
          ws.forEach((w, k) => {
            w.getAnimations().forEach((a) => a.cancel());
            if (reduced) { w.style.opacity = 1; w.style.transform = 'none'; return; }
            w.animate([{ opacity: 0, transform: 'translateY(0.5em)' }, { opacity: 1, transform: 'translateY(0)' }],
              { duration: 640, delay: 160 + k * 38, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
          });
        } else if (n === cur) {
          ws.forEach((w) => {
            w.getAnimations().forEach((a) => a.cancel());
            if (reduced) { w.style.opacity = 0; return; }
            w.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-0.35em)' }],
              { duration: 220, easing: 'ease-in', fill: 'forwards' });
          });
        } else {
          ws.forEach((w) => { w.getAnimations().forEach((a) => a.cancel()); });
        }
      });
    }

    function setArt(i, dir) {
      arts.forEach((el) => {
        const mine = +el.dataset.for === i;
        const was = +el.dataset.for === cur;
        el.getAnimations().forEach((a) => a.finish());
        if (mine) {
          el.style.visibility = 'visible';
          if (reduced) { el.style.clipPath = 'inset(0 0 0 0 round 12px)'; return; }
          el.animate([
            { clipPath: dir > 0 ? 'inset(100% 0 0 0 round 12px)' : 'inset(0 0 100% 0 round 12px)', transform: 'scale(1.06)' },
            { clipPath: 'inset(0 0 0 0 round 12px)', transform: 'scale(1)' },
          ], { duration: 1000, delay: 120, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
        } else if (was) {
          if (reduced) { el.style.visibility = 'hidden'; return; }
          const a = el.animate([
            { clipPath: 'inset(0 0 0 0 round 12px)' },
            { clipPath: dir > 0 ? 'inset(0 0 100% 0 round 12px)' : 'inset(100% 0 0 0 round 12px)' },
          ], { duration: 560, easing: 'cubic-bezier(0.55, 0, 0.75, 0.2)', fill: 'forwards' });
          a.onfinish = () => { el.style.visibility = 'hidden'; a.cancel(); el.style.clipPath = 'inset(100% 0 0 0 round 12px)'; };
        }
      });
    }

    function go(i) {
      if (i === cur) return;
      const dir = i > cur ? 1 : -1;
      setFig(i, dir);
      setCap(i);
      setArt(i, dir);
      cur = i;
    }

    addEventListener('resize', () => {
      cols.forEach((c) => { c.el.style.width = widthOf(c.ch) + 'px'; });
    });

    listen(() => {
      if (root.dataset.nums !== 'roll') return;
      const p = trackProgress(track);
      const f = p * N;
      go(clamp(Math.floor(f), 0, N - 1));
      segs.forEach((s, j) => s.style.setProperty('--f', clamp(f - j, 0, 1).toFixed(3)));
    });
    if (document.fonts) document.fonts.ready.then(() => { for (const k in wCache) delete wCache[k]; cols.forEach((c) => { c.el.style.width = widthOf(c.ch) + 'px'; }); });
  }

  /* ======================================================================
     B — Pixels
     ====================================================================== */
  function initPixels() {
    const track = document.getElementById('pixTrack');
    const pin = track.querySelector('.pix-pin');
    const canvas = document.getElementById('pixCanvas');
    const ctx = canvas.getContext('2d');
    const capsEl = document.getElementById('pixCaps');
    const caps = STATS.map((s) => {
      const p = document.createElement('p');
      p.className = 'pix-cap';
      p.textContent = s.cap;
      capsEl.appendChild(p);
      return p;
    });

    const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    const INK = [238, 239, 245], DIM = [122, 129, 148], BLUE = [111, 160, 255];
    const snap = (c) => c.map((v) => clamp(Math.round(v / 8) * 8, 0, 248));

    // Each figure is a row of parts: text (optionally filled with art) or an image.
    let IM = {};
    const PARTS = () => [
      [{ text: '5M+', fill: IM.collage }],
      [{ text: '15+' }],
      [{ text: '2%' }, { text: ' → ', color: DIM }, { text: '22%', color: BLUE }],
      [{ text: '#1' }, { gap: 0.22 }, { img: IM.keyart, h: 0.82, fine: true }],
      [{ text: '$1–1.5' }],
      [{ text: '6' }, { gap: 0.2 }, { img: IM.steam, h: 0.56, fine: true, alpha: true }],
    ];

    let W = 0, Hh = 0, S = 4, dpr = 1;
    let P = 0, px, py, states = [], capTops = [], stars, lift, twk;

    function rasterize() {
      W = pin.clientWidth; Hh = pin.clientHeight;
      if (!W || !Hh) return false;
      S = innerWidth < 700 ? 3 : 4;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr);
      const pad = clamp(W * 0.06, 20, 64);
      const x0 = Math.round(pad / S) * S;
      const y0 = W > 900 ? clamp(Hh * 0.26, 184, 256) : 164;
      const maxW = W - 2 * pad;
      const Fmax = W > 900 ? clamp(W * 0.17, 84, 250) : clamp(W * 0.26, 72, 150);
      const font = (F) => '500 ' + F + 'px "Bricolage Grotesque", "Hanken Grotesk", sans-serif';
      const off = document.createElement('canvas');
      off.width = W; off.height = Hh;
      const o = off.getContext('2d', { willReadFrequently: true });

      const parts = PARTS();
      states = [];
      capTops = [];
      parts.forEach((row) => {
        // measure at 100px, then scale to fit
        o.font = font(100);
        let wsum = 0;
        row.forEach((pt) => {
          if (pt.text) pt.w = o.measureText(pt.text).width;
          else if (pt.gap) pt.w = pt.gap * 100;
          else if (pt.img) pt.w = pt.h * 100 * (pt.img ? pt.img.width / pt.img.height : 2);
          wsum += pt.w;
        });
        const F = Math.min(Fmax, (maxW / wsum) * 100);
        o.font = font(F);
        const m = o.measureText('0');
        const asc = m.actualBoundingBoxAscent, top = y0, base = Math.round(top + asc);
        const desc = Math.max(0, ...row.filter((pt) => pt.text).map((pt) => o.measureText(pt.text).actualBoundingBoxDescent));
        const pts = [];
        let x = x0;
        row.forEach((pt) => {
          const w = (pt.w / 100) * F;
          const c = pt.fine || F < 120 ? S : S * 2;
          let rx = x, ry, rw = w, rh;
          o.clearRect(0, 0, W, Hh);
          o.globalCompositeOperation = 'source-over';
          if (pt.text) {
            o.font = font(F);
            o.textBaseline = 'alphabetic';
            o.fillStyle = '#fff';
            o.fillText(pt.text, x, base);
            ry = top - F * 0.1; rh = F * 1.25;
            if (pt.fill) {
              o.globalCompositeOperation = 'source-in';
              const ar = pt.fill.width / pt.fill.height;
              const fh = rh * 1.1, fw = Math.max(rw, fh * ar);
              o.drawImage(pt.fill, rx, ry, fw, fw / ar);
              o.globalCompositeOperation = 'source-over';
            }
          } else if (pt.img) {
            rh = F * pt.h;
            ry = base - asc / 2 - rh / 2;
            o.drawImage(pt.img, rx, ry, rw, rh);
          }
          if (!pt.gap) {
            const d = o.getImageData(0, 0, W, Hh).data;
            const gx0 = Math.floor(rx / c) * c, gy0 = Math.floor(ry / c) * c;
            for (let gy = gy0; gy < ry + rh; gy += c) {
              for (let gx = gx0; gx < rx + rw; gx += c) {
                const sx = Math.round(gx + c / 2), sy = Math.round(gy + c / 2);
                if (sx < 0 || sy < 0 || sx >= W || sy >= Hh) continue;
                const k = (sy * W + sx) * 4;
                const a = d[k + 3];
                if (a < (pt.img && pt.alpha ? 150 : 120)) continue;
                let col;
                if (pt.fill || pt.img) {
                  col = [d[k], d[k + 1], d[k + 2]];
                  if (pt.fill) col = col.map((v) => v * 0.8 + 255 * 0.2); // lift dark art off the night sky
                } else col = pt.color || INK;
                pts.push([gx, gy, c, snap(col)]);
              }
            }
          }
          x += w;
        });
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        states.push(pts);
        capTops.push(top + asc + desc + Math.max(24, F * 0.18));
      });

      P = Math.max(...states.map((s) => s.length));
      const rnd = ((s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(2026);
      stars = Array.from({ length: P }, () => [Math.floor(rnd() * W / S) * S, Math.floor(rnd() * Hh * 0.62 / S) * S, 0.18 + rnd() * 0.5]);
      lift = Array.from({ length: P }, () => (rnd() - 0.35) * Hh * 0.3);
      twk = Array.from({ length: P }, () => rnd() * Math.PI * 2);

      caps.forEach((c, i) => {
        c.style.left = x0 + 'px';
        c.style.top = capTops[i] + 'px';
      });
      return true;
    }

    // state 0 = scattered stars, 1..N = figures
    function at(s, i) {
      if (s === 0) { const st = stars[i]; return [st[0], st[1], S, INK, i % 23 === 0 ? st[2] : 0]; }
      // spare pixels hide under a pixel of the figure, so they can fly out of it later
      const L = states[s - 1];
      const t = L[i < L.length ? i : (i * 7919) % L.length];
      return [t[0], t[1], t[2], t[3], 1];
    }
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    let F = 0, time = 0;
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, Hh);
      const k = Math.min(Math.floor(F), N - 1);
      const fr = F - k;
      const t = reduced ? (fr > 0.5 ? 1 : 0) : sm(0.18, 0.82, fr);
      for (let i = 0; i < P; i++) {
        const A = at(k, i), B = at(k + 1, i);
        let e;
        if (t <= 0) e = 0; else if (t >= 1) e = 1;
        else {
          const rank = (B[4] === 1 ? B[0] : A[0]) / W; // sweep left to right
          e = ease(clamp(t * 1.6 - rank * 0.6, 0, 1));
        }
        let x = A[0] + (B[0] - A[0]) * e;
        let y = A[1] + (B[1] - A[1]) * e - Math.sin(Math.PI * e) * lift[i];
        const size = Math.round((A[2] + (B[2] - A[2]) * e) / S) * S || S;
        let al = A[4] + (B[4] - A[4]) * e;
        if (al < 1) al *= 0.75 + 0.25 * Math.sin(time * 0.0016 + twk[i]);
        if (al <= 0.02) continue;
        x = Math.round(x / S) * S; y = Math.round(y / S) * S;
        const c = A[3], d = B[3];
        ctx.globalAlpha = al;
        ctx.fillStyle = 'rgb(' + Math.round(c[0] + (d[0] - c[0]) * e) + ',' + Math.round(c[1] + (d[1] - c[1]) * e) + ',' + Math.round(c[2] + (d[2] - c[2]) * e) + ')';
        ctx.fillRect(x, y, size, size);
      }
      ctx.globalAlpha = 1;
      caps.forEach((c, i) => {
        const s = i + 1;
        const o = s === k ? 1 - sm(0, 0.22, t) : s === k + 1 ? sm(0.55, 0.85, t) : 0;
        c.style.opacity = o.toFixed(3);
        c.style.transform = 'translateY(' + ((1 - o) * 10).toFixed(1) + 'px)';
      });
    }

    let ready = false, visible = false, loop = 0;
    function frame(ts) {
      time = ts;
      if (ready) draw();
      loop = visible && !reduced ? requestAnimationFrame(frame) : 0;
    }
    new IntersectionObserver((en) => {
      visible = en[0].isIntersecting;
      if (visible && !loop) loop = requestAnimationFrame(frame);
    }).observe(track);

    Promise.all([load('assets/nums-collage.jpg'), load('assets/nums-keyart.jpg'), load('assets/steam-logo.png'), document.fonts ? document.fonts.ready : 0])
      .then(([collage, keyart, steam]) => {
        IM = { collage, keyart, steam };
        ready = rasterize();
        listen(update);
      });

    function update() {
      if (root.dataset.nums !== 'pixels') return;
      if (!ready || pin.clientWidth !== W || pin.clientHeight !== Hh) ready = rasterize();
      // short lead-in (stars), one stretch per figure, the last one holds
      F = clamp(trackProgress(track) * (N + 0.35), 0, N);
      if (ready) draw();
    }
  }

  /* ======================================================================
     C — Ledger
     ====================================================================== */
  function initLedger() {
    const sec = document.querySelector('.nx-ledger');
    const rows = [...sec.querySelectorAll('.lg-row')];
    const E = 'cubic-bezier(0.22, 1, 0.36, 1)';

    sec.querySelectorAll('[data-split]').forEach((el) => {
      const txt = el.textContent;
      el.setAttribute('aria-label', txt);
      el.innerHTML = '<span class="clip" aria-hidden="true">' + [...txt].map((ch) => '<span class="ch">' + ch + '</span>').join('') + '</span>';
    });

    if (reduced) return;
    rows.forEach((r) => {
      r.style.setProperty('--rule', 0);
      r.querySelectorAll('.ch, .lg-count, .lg-keyart, .lg-steam, .lg-cap').forEach((el) => { el.style.opacity = 0; });
      const ar = r.querySelector('.lg-arrow');
      if (ar) ar.style.setProperty('--draw', 220);
    });

    function play(r) {
      const rule = r.animate ? null : null;
      let v = 0; const t0 = performance.now();
      (function step(now) {
        v = clamp((now - t0) / 1100, 0, 1);
        r.style.setProperty('--rule', (1 - Math.pow(1 - v, 3)).toFixed(4));
        if (v < 1) requestAnimationFrame(step);
      })(t0);
      r.querySelectorAll('.ch').forEach((ch, i) => {
        ch.style.opacity = '';
        ch.animate([{ transform: 'translateY(108%)' }, { transform: 'translateY(0)' }], { duration: 900, delay: 120 + i * 50, easing: E, fill: 'both' });
      });
      const ka = r.querySelector('.lg-keyart');
      if (ka) {
        ka.style.opacity = '';
        ka.animate([{ opacity: 0, transform: 'translateY(30%) rotate(10deg)' }, { opacity: 1, transform: 'translateY(0) rotate(3deg)' }], { duration: 1100, delay: 260, easing: E, fill: 'both' });
      }
      const st = r.querySelector('.lg-steam');
      if (st) {
        st.style.opacity = '';
        st.animate([{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 300, easing: E, fill: 'both' });
      }
      const ar = r.querySelector('.lg-arrow');
      const cnt = r.querySelector('.lg-count');
      if (ar && cnt) {
        const a0 = performance.now() + 320;
        (function step(now) {
          const v = clamp((now - a0) / 650, 0, 1);
          ar.style.setProperty('--draw', (220 * (1 - (1 - Math.pow(1 - v, 3)))).toFixed(1));
          if (v < 1) requestAnimationFrame(step);
        })(performance.now());
        cnt.style.opacity = '';
        const from = +cnt.dataset.from, to = +cnt.dataset.to, c0 = performance.now() + 620;
        cnt.textContent = from;
        cnt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600, fill: 'both' });
        (function step(now) {
          const v = clamp((now - c0) / 1300, 0, 1);
          cnt.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - v, 4)));
          if (v < 1) requestAnimationFrame(step);
        })(performance.now());
      }
      const cap = r.querySelector('.lg-cap');
      cap.style.opacity = '';
      cap.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 380, easing: E, fill: 'both' });
    }

    const io = new IntersectionObserver((en) => {
      en.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        play(e.target);
      });
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.2 });
    rows.forEach((r) => io.observe(r));

    // 5M+ is cut from one piece of art: each letter shows its own slice of it,
    // and the art drifts a little as the row passes
    const artChars = [...sec.querySelectorAll('.lg-art-text .ch')];

    // A soft spotlight: the row nearest the reading line is at full strength
    listen(() => {
      if (root.dataset.nums !== 'ledger') return;
      const mid = innerHeight * 0.48;
      if (artChars.length) {
        const b = artChars[0].parentNode.getBoundingClientRect();
        const drift = reduced ? 0 : clamp((b.top - mid) / innerHeight, -1, 1) * 80;
        artChars.forEach((ch) => { const x = (drift - 60 - ch.offsetLeft) + 'px 50%'; ch.style.backgroundPosition = '0 0, ' + x; });
      }
      rows.forEach((r) => {
        const b = r.getBoundingClientRect();
        const d = Math.abs(b.top + b.height / 2 - mid);
        r.style.setProperty('--lit', clamp(1 - (d - innerHeight * 0.16) / (innerHeight * 0.3), 0, 1).toFixed(3));
      });
    });
  }

  const INIT = { now() {}, roll: initRoll, pixels: initPixels, ledger: initLedger };

  const h = location.hash.slice(1);
  const first = OPTS.includes(h) ? h : 'roll';
  show(first, false);
  if (OPTS.includes(h)) setTimeout(() => show(h, true), 600);
})();
