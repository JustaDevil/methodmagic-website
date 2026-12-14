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
  const OPTS = ['now', 'editorial', 'pop', 'cards'];
  const LABEL = { now: 'Now', editorial: 'Editorial', pop: 'Pop', cards: 'Cards' };
  const SECTION = { now: '.nums', editorial: '.nx-ed', pop: '.nx-pop', cards: '.nx-cards' };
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


  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ioe = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ======================================================================
     Editorial
     ====================================================================== */
  function initEditorial() {
    const sec = document.querySelector('.nx-ed');
    const E = 'cubic-bezier(0.22, 1, 0.36, 1)';
    sec.querySelectorAll('[data-ed-lines]').forEach((el) => {
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = '<span class="ed-line" aria-hidden="true"><span>' + el.innerHTML + '</span></span>';
    });
    const blocks = [...sec.querySelectorAll('[data-ed]')];
    const strike = sec.querySelector('.ed-was path');
    const now = sec.querySelector('.ed-now');
    const corr = sec.querySelector('.ed-c');
    const pars = [...sec.querySelectorAll('[data-ed-par]')];
    if (!reduced) {
      blocks.forEach((b) => {
        b.querySelectorAll('.ed-line > span').forEach((l) => { l.style.transform = 'translateY(105%)'; });
        b.querySelectorAll('.ed-deck, .ed-folio').forEach((d) => { d.style.opacity = 0; });
        b.querySelectorAll('.ed-photo').forEach((ph) => { ph.style.clipPath = 'inset(100% 0 0 0)'; });
      });
      const io = new IntersectionObserver((en) => en.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const b = e.target;
        b.querySelectorAll('.ed-line > span').forEach((l, i) => {
          l.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 1100, delay: i * 80, easing: E, fill: 'forwards' });
        });
        b.querySelectorAll('.ed-photo').forEach((ph) => {
          ph.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1300, delay: 120, easing: E, fill: 'forwards' });
        });
        b.querySelectorAll('.ed-deck, .ed-folio').forEach((d) => {
          d.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 260, easing: E, fill: 'forwards' });
        });
      }), { rootMargin: '0px 0px -12% 0px' });
      blocks.forEach((b) => io.observe(b));
    }
    listen(() => {
      if (root.dataset.nums !== 'editorial') return;
      const H = innerHeight;
      // the editor's pen: the 2% is struck out as the line comes up the page, then 22% is written in
      const r = corr.getBoundingClientRect();
      const k = reduced ? 1 : clamp((H * 0.86 - r.top) / (H * 0.32), 0, 1);
      strike.style.setProperty('--strike', (1 - sm(0, 0.7, k)).toFixed(3));
      now.style.opacity = (0.08 + 0.92 * sm(0.55, 1, k)).toFixed(3);
      if (!reduced) pars.forEach((im) => {
        const b = im.parentNode.getBoundingClientRect();
        const c = (b.top + b.height / 2 - H / 2) / H;
        im.style.transform = 'translateY(' + (-6 + c * 10).toFixed(2) + '%)';
      });
    });
    strike.setAttribute('pathLength', '1');
  }

  /* ======================================================================
     Pop
     ====================================================================== */
  function initPop() {
    const sec = document.querySelector('.nx-pop');
    const panels = [...sec.querySelectorAll('.pop-panel')];
    const burst = sec.querySelector('.pop-burst');
    if (!reduced) {
      panels.forEach((p) => p.classList.add('pop-wait'));
      let queue = [], timer = 0;
      const flush = () => {
        const p = queue.shift();
        if (!p) { timer = 0; return; }
        const tilt = (panels.indexOf(p) % 2 ? 1 : -1) * 2.5;
        p.classList.remove('pop-wait');
        p.animate([{ transform: 'scale(1.08) rotate(' + tilt + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 360, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'backwards' });
        p.classList.add('pop-in');
        timer = setTimeout(flush, 140);
      };
      const io = new IntersectionObserver((en) => en.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        queue.push(e.target);
        if (!timer) flush();
      }), { rootMargin: '0px 0px -15% 0px' });
      panels.forEach((p) => io.observe(p));
    }
    listen(() => {
      if (root.dataset.nums !== 'pop' || reduced) return;
      const r = burst.getBoundingClientRect();
      burst.style.setProperty('--spin', (-14 + ((innerHeight - r.top) / innerHeight) * 14).toFixed(2) + 'deg');
    });
  }

  /* ======================================================================
     Cards
     ====================================================================== */
  /* Holo shine: one small WebGL canvas that rides on the front card.
     Rendered at a third of the card's size and scaled up crisp, so the foil
     is made of the same chunky pixels as the sky behind. */
  function makeShine() {
    const cv = document.createElement('canvas');
    cv.className = 'cd-shine';
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return null;
    const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const FS = [
      'precision mediump float;',
      'uniform vec2 r;uniform float t;uniform vec2 tl;uniform float ed;uniform float k;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'vec3 rainbow(float x){return .5+.5*cos(6.28318*(x+vec3(0.,.33,.67)));}',
      'void main(){',
      '  vec2 c=floor(gl_FragCoord.xy);vec2 uv=(c+.5)/r;',
      '  vec2 q=uv-.5;q.x*=r.x/r.y;',
      // bands of foil slide across the card as it tilts; the rare card also swirls
      '  float a=dot(q,vec2(.8,.6))*2.2+tl.x*.9+tl.y*.55+t*.05;',
      '  a+=ed*.12*sin(q.x*7.+q.y*5.+t*.8);',
      '  vec3 brand=mix(vec3(.94,0.,1.),vec3(.03,.36,1.),.5+.5*sin(a*6.28318));',
      '  vec3 col=mix(brand,rainbow(a),.2+.8*ed);',
      '  float bands=pow(.5+.5*sin(a*6.28318*3.),4.);',
      '  bands*=mix(.3,1.,smoothstep(.42,.56,uv.y));',
      '  float g=exp(-pow(uv.x*.9+uv.y*.45-(.68+tl.x*.6),2.)*26.);',
      '  float s=step(.972,h(c))*pow(.5+.5*sin(t*2.4+h(c+7.)*40.),8.);',
      '  float d=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));',
      '  float e=smoothstep(.075,0.,d);',
      '  float m=(.12+.33*ed)*bands+.42*g+e*(.35+.5*ed);',
      '  vec3 o=col*m+vec3(1.)*s*(.45+.55*ed);',
      '  o=floor(o*9.+.5)/9.;',
      '  gl_FragColor=vec4(o*k,1.);',
      '}',
    ].join('\n');
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['r', 't', 'tl', 'ed', 'k'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    return {
      cv,
      size(w, h) {
        const W = Math.max(8, Math.round(w / 3)), H = Math.max(8, Math.round(h / 3));
        if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      },
      draw(t, tx, ty, ed, k) {
        gl.uniform2f(U.r, cv.width, cv.height);
        gl.uniform1f(U.t, t);
        gl.uniform2f(U.tl, tx, ty);
        gl.uniform1f(U.ed, ed);
        gl.uniform1f(U.k, k);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  function initCards() {
    const track = document.getElementById('cdTrack');
    const pin = track.querySelector('.cd-pin');
    const cards = [...track.querySelectorAll('.cd-card')];
    const flips = cards.map((c) => c.querySelector('.cd-flip'));
    const faces = cards.map((c) => c.querySelector('.cd-face'));
    // dimming is an overlay's opacity, which the compositor handles on its own
    const shades = faces.map((f) => { const x = document.createElement('i'); x.className = 'cd-shade'; x.setAttribute('aria-hidden', 'true'); f.appendChild(x); return x; });
    const cue = document.getElementById('cdCue');
    const prog = document.getElementById('cdProgress');
    const segs = [...prog.children];
    const shine = makeShine();
    // only touch the DOM when a value actually changes, so idle frames cost no style work
    const put = (el, prop, val) => {
      const c = el.__nx || (el.__nx = {});
      if (c[prop] === val) return;
      c[prop] = val;
      if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
    };
    const aura = document.createElement('div');
    aura.className = 'cd-aura';
    aura.setAttribute('aria-hidden', 'true');

    // shared state between the scroll pass and the shine loop
    const st = { a: 0, front: -1, k: 1, ed: 0, edNow: 0 };
    let ptrX = 0, ptrY = 0, tiltX = 0, tiltY = 0, visible = false, loopOn = false;

    function setFront(f) {
      if (f === st.front) return;
      if (st.front >= 0) { put(faces[st.front], 'transform', ''); faces[st.front].classList.remove('cd-front'); }
      st.front = f;
      // the idle sway is a CSS animation, so it runs on the compositor
      faces[f].classList.add('cd-front');
      st.sway = reduced ? null : faces[f].getAnimations().find((x) => x.animationName === 'cd-sway') || null;
      cards[f].prepend(aura);
      if (shine) {
        faces[f].appendChild(shine.cv);
        shine.size(faces[f].offsetWidth, faces[f].offsetHeight);
      }
    }

    // the cue deals the next card: scroll to where it lands at the front
    cue.addEventListener('click', () => {
      const r = track.getBoundingClientRect();
      const max = r.height - innerHeight;
      const next = Math.min(N - 1, st.front + 1);
      const y = r.top + scrollY + max * 0.8 * (next / (N - 0.2)) + 2;
      if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    });

    pin.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || st.front < 0) return;
      const r = cards[st.front].getBoundingClientRect();
      ptrX = clamp((e.clientX - (r.left + r.width / 2)) / (r.width * 0.9), -1, 1);
      ptrY = clamp((e.clientY - (r.top + r.height / 2)) / (r.height * 0.9), -1, 1);
    });
    pin.addEventListener('pointerleave', () => { ptrX = 0; ptrY = 0; });

    function frame(now) {
      const t = reduced ? 0 : now / 1000;
      // Balatro-ish: the front card leans toward the pointer (JS, only while it moves)
      // and sways a little at rest (CSS); the foil follows both
      let wx = 0, wy = 0;
      if (st.sway && st.sway.currentTime != null) {
        const ph = (Number(st.sway.currentTime) % 7000) / 7000 * 6.28318;
        wx = -Math.cos(ph) * 0.22;
        wy = -Math.sin(ph) * 0.22;
      }
      tiltX += (ptrX - tiltX) * 0.08;
      tiltY += (ptrY - tiltY) * 0.08;
      st.edNow += (st.ed - st.edNow) * (reduced ? 1 : 0.06);
      if (st.front >= 0) {
        put(faces[st.front], 'transform', reduced ? '' : 'rotateX(' + (-tiltY * 9).toFixed(1) + 'deg) rotateY(' + (tiltX * 12).toFixed(1) + 'deg)');
        if (shine) shine.draw(t, (reduced ? 0 : tiltX + wx) + (st.a - st.front) * 2, reduced ? 0 : tiltY + wy, st.edNow, st.k);
        put(aura, 'opacity', (st.k * st.edNow).toFixed(2));
      }
    }
    function loop(now) {
      if (!visible || root.dataset.nums !== 'cards' || reduced) { loopOn = false; return; }
      frame(now);
      requestAnimationFrame(loop);
    }
    function ensureLoop() {
      if (reduced) { frame(0); return; }
      if (!loopOn && visible && root.dataset.nums === 'cards') { loopOn = true; requestAnimationFrame(loop); }
    }
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; ensureLoop(); }).observe(track);
    addEventListener('resize', () => { if (shine && st.front >= 0) shine.size(faces[st.front].offsetWidth, faces[st.front].offsetHeight); });

    // the deal takes the first part of the track; the rest lays all six out face up
    const DEAL = 0.8;
    const kicker = track.querySelector('.nums-kicker');
    const hand = document.getElementById('cdHand');
    let G = null;
    function measure() {
      // spread layout: the biggest grid of the six that fits between the title and the bar
      const pr = pin.getBoundingClientRect(), hr = hand.getBoundingClientRect();
      const kr = kicker.getBoundingClientRect(), br = prog.getBoundingClientRect();
      const cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
      const oy = parseFloat(getComputedStyle(cards[0]).transformOrigin.split(' ')[1]) || ch * 2.1;
      const m = clamp(innerWidth * 0.045, 16, 64), g = clamp(innerWidth * 0.014, 10, 22);
      const L = m, R = pr.width - m, T = kr.bottom - pr.top + g * 1.4, B = br.top - pr.top - g * 1.4;
      const fit = (cols) => {
        const rows = Math.ceil(N / cols);
        return { cols, rows, s: Math.min((R - L - (cols - 1) * g) / cols / cw, (B - T - (rows - 1) * g) / rows / ch, 1) };
      };
      const opts = [6, 3, 2].map(fit);
      const best = opts.reduce((x, y) => (y.s > x.s ? y : x));
      // a single row reads as a hand laid on the table: prefer it when it is nearly as big
      const pick = opts[0].s >= best.s * 0.9 ? opts[0] : best;
      const sw = cw * pick.s, shh = ch * pick.s;
      const x0 = (L + R) / 2 - (pick.cols * sw + (pick.cols - 1) * g) / 2 + sw / 2;
      const y0 = (T + B) / 2 - (pick.rows * shh + (pick.rows - 1) * g) / 2 + shh / 2;
      const hx = hr.left - pr.left, hy = hr.top - pr.top;
      const vy = ch / 2 - oy; // from the rotation origin up to the card's center
      G = {
        s: pick.s,
        pos: cards.map((_, i) => {
          const col = i % pick.cols, row = Math.floor(i / pick.cols);
          const dx = x0 + col * (sw + g) - hx, dy = y0 + row * (shh + g) - hy;
          return { tx: dx, ty: dy + vy * (1 - pick.s) };
        }),
      };
    }
    addEventListener('resize', () => { G = null; });

    listen(() => {
      if (root.dataset.nums !== 'cards') return;
      if (!G) measure();
      const p = trackProgress(track);
      const q = clamp(p / DEAL, 0, 1);
      // each card holds a moment at the front: ease the hand between whole positions
      const raw = clamp(q * (N - 0.2) - 0.2, 0, N - 1);
      const base = Math.floor(raw), fr = raw - base;
      const a = reduced ? Math.round(raw) : base + ioe(clamp((fr - 0.2) / 0.6, 0, 1));
      // once the last card has had its moment, all six are laid out face up, left to right
      const sp = reduced ? (p > DEAL + 0.06 ? 1 : 0) : sm(DEAL + 0.02, 0.97, p);
      const phone = innerWidth < 700;
      const step = phone ? 7 : 8;
      cards.forEach((c, i) => {
        const d = i - a, ad = Math.abs(d);
        const e = reduced ? sp : ioe(clamp((sp - i * 0.05) / 0.75, 0, 1));
        const P = G.pos[i];
        const rot = d * step * (1 - e);
        const sc = (1 - Math.min(ad, 3) * 0.06) * (1 - e) + G.s * e;
        put(c, 'transform', 'translate(' + (P.tx * e).toFixed(1) + 'px,' + (P.ty * e).toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')');
        put(c, 'zIndex', String(e > 0.5 ? 50 + i : 100 - Math.round(ad * 10)));
        // cards still to come are face down; each turns face up as it reaches the front
        const flip = reduced ? (d > 0.5 ? 180 : 0) : clamp(d, 0, 1) * 180;
        put(flips[i], 'transform', 'rotateY(' + (flip * (1 - e)).toFixed(1) + 'deg)');
        put(shades[i], 'opacity', ad < 0.05 ? '0' : (Math.min(ad, 1.5) * 0.4 * (1 - e)).toFixed(2));
        // laid out small, a card's caption gets a larger size so it stays readable
        if (c.classList.contains('cd-small') !== e > 0.5) c.classList.toggle('cd-small', e > 0.5);
        const dim = ad > 0.5 && e < 0.5;
        if (c.classList.contains('cd-dim') !== dim) c.classList.toggle('cd-dim', dim);
      });

      // shine follows the card at the front; the last card is the rare one
      const front = clamp(Math.round(a), 0, N - 1);
      setFront(front);
      st.a = a;
      st.k = 1 - clamp(Math.abs(a - front) * 2.5, 0, 1);
      st.ed = front === N - 1 ? 1 : 0;

      // progress: one segment per card, filling as it comes up
      segs.forEach((sg, i) => put(sg, '--f', clamp(a + 1 - i, 0, 1).toFixed(3)));
      if (prog.getAttribute('aria-valuenow') !== String(front + 1)) prog.setAttribute('aria-valuenow', String(front + 1));
      // the prompt stays up through the deal and leaves once the last card is in
      const cueO = 1 - sm(DEAL * 0.86, DEAL * 0.93, p);
      put(cue, '--cue', cueO.toFixed(2));
      put(cue, '--cue-vis', cueO < 0.02 ? 'hidden' : 'visible');
      if (cue.classList.contains('is-gone') !== cueO < 0.02) cue.classList.toggle('is-gone', cueO < 0.02);
      ensureLoop();
    });
  }

  const INIT = { now() {}, editorial: initEditorial, pop: initPop, cards: initCards };

  const h = location.hash.slice(1);
  const first = OPTS.includes(h) ? h : 'editorial';
  show(first, false);
  if (OPTS.includes(h)) setTimeout(() => show(h, true), 600);
})();
