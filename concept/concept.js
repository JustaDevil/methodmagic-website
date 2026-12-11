/* METHOD//MAGIC concept "The Split": vanilla JS, no dependencies. */
(function () {
  document.documentElement.classList.remove('no-js');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- The lens: a window from the method (paper) into the magic (night + key art) ----------
     Mouse: follows the cursor inside the title band. Touch: tap or drag to move it.
     Idle: one slow sweep on load, then it parks and the loop stops (WCAG 2.2.2).
     Hero only: the lens opens wider as the hero scrolls away (native scroll, no hijack). */
  function makeLens(stage, opts) {
    var title = stage.querySelector(opts.title);
    var magic = stage.querySelector('.split-magic');
    var lens = stage.querySelector('.lens');
    if (!title || !magic || !lens) return;
    var R = function () { return Math.max(64, Math.min(opts.max, window.innerWidth * opts.k)); };
    var cur = { x: 0, y: 0, r: 0 }, target = { x: 0, y: 0, r: 0 };
    var mode = 'idle', sweepStart = 0, raf = null, visible = false, scrollGrow = 0;

    function box() {
      var sb = stage.getBoundingClientRect(), tb = title.getBoundingClientRect();
      return { ox: tb.left - sb.left, oy: tb.top - sb.top, w: tb.width, h: tb.height, sb: sb };
    }
    function park() {
      var b = box();
      target.x = b.ox + b.w * opts.parkX; target.y = b.oy + b.h * opts.parkY; target.r = opts.rest === false ? 0 : R() * 0.8;
    }
    function clampY(y, r) {
      var b = box();
      var minY = Math.max(b.oy + r * 0.25, opts.header ? 96 + r * 0.6 - Math.max(0, -b.sb.top) : 0);
      return Math.max(minY, Math.min(b.oy + b.h - r * 0.25, y));
    }
    function paint() {
      var b = box(), r = cur.r + scrollGrow;
      magic.style.setProperty('--mx', (cur.x - b.ox).toFixed(1) + 'px');
      magic.style.setProperty('--my', (cur.y - b.oy).toFixed(1) + 'px');
      magic.style.setProperty('--r', r.toFixed(1) + 'px');
      stage.style.setProperty('--lx', cur.x.toFixed(1) + 'px');
      stage.style.setProperty('--ly', cur.y.toFixed(1) + 'px');
      stage.style.setProperty('--r', r.toFixed(1) + 'px');
      lens.style.opacity = r > 6 && scrollGrow < 40 ? 1 : 0;
    }
    function settled() {
      return Math.abs(target.x - cur.x) < 0.3 && Math.abs(target.y - cur.y) < 0.3 && Math.abs(target.r - cur.r) < 0.3;
    }
    function tick(now) {
      raf = null;
      if (mode === 'sweep') {
        var t = (now - sweepStart) / 1000, b = box();
        if (t > 6.5) { mode = 'idle'; park(); }
        else {
          target.x = b.ox + b.w * (0.5 + Math.sin(t * 0.9) * 0.34);
          target.y = b.oy + b.h * (0.45 + Math.sin(t * 1.8 + 0.6) * 0.22);
          target.r = R() * 0.8;
        }
      }
      var k = mode === 'follow' ? 0.22 : 0.07;
      cur.x += (target.x - cur.x) * k; cur.y += (target.y - cur.y) * k; cur.r += (target.r - cur.r) * 0.12;
      paint();
      if (visible && (mode !== 'idle' || !settled())) raf = requestAnimationFrame(tick);
    }
    function wake() { if (!raf && visible && !reduce) raf = requestAnimationFrame(tick); }
    function pointTo(e) {
      var b = box(), r = R();
      var x = e.clientX - b.sb.left, y = e.clientY - b.sb.top;
      var inBand = y > b.oy - r * 0.5 && y < b.oy + b.h + r * 0.3;
      if (!inBand) { mode = 'idle'; park(); target.r = e.pointerType === 'mouse' ? 0 : target.r; wake(); return; }
      mode = 'follow'; target.x = x; target.y = clampY(y, r); target.r = r; wake();
    }

    park(); cur.x = target.x; cur.y = target.y;
    if (reduce) { cur.r = target.r; paint(); window.addEventListener('resize', function () { park(); cur.x = target.x; cur.y = target.y; cur.r = target.r; paint(); }); return; }

    if (finePointer) {
      stage.addEventListener('pointermove', pointTo);
      stage.addEventListener('pointerleave', function () { mode = 'idle'; park(); wake(); });
    }
    stage.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') pointTo(e); });
    stage.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' && e.buttons) pointTo(e); });

    if (opts.grow) {
      window.addEventListener('scroll', function () {
        var sb = stage.getBoundingClientRect();
        var p = Math.max(0, Math.min(1, -sb.top / (sb.height * 0.75)));
        scrollGrow = p * p * Math.hypot(sb.width, sb.height) * 0.7;
        if (mode === 'sweep' && p > 0.05) { mode = 'idle'; park(); }
        wake(); if (!raf) paint();
      }, { passive: true });
    }
    window.addEventListener('resize', function () { if (mode !== 'follow') park(); wake(); });

    var started = false;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        visible = e.isIntersecting;
        if (visible && !started && opts.sweep) { started = true; mode = 'sweep'; sweepStart = performance.now(); }
        if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = null; }
      });
    }).observe(stage);
  }

  var hero = document.querySelector('[data-split="hero"]');
  function footVar() {
    var f = hero && hero.querySelector('.hero-foot');
    if (f) hero.style.setProperty('--foot', (hero.getBoundingClientRect().bottom - f.getBoundingClientRect().top + 1) + 'px');
  }
  footVar(); window.addEventListener('resize', footVar);
  if (hero) makeLens(hero, { title: '.hero-title', max: 190, k: 0.13, parkX: 0.72, parkY: 0.3, sweep: true, grow: true, header: true });
  var ct = document.querySelector('[data-split="contact"]');
  if (ct) makeLens(ct, { title: '.ct-type', max: 170, k: 0.12, parkX: 0.18, parkY: 0.5, sweep: false, grow: false, rest: false });

  var fb = document.querySelector('[data-split="feature"]');
  if (fb) makeLens(fb, { title: '.fb-type', max: 120, k: 0.08, parkX: 0.8, parkY: 0.5, sweep: false, grow: false, rest: false });

  /* ---------- Mobile menu ---------- */
  var hd = document.querySelector('.hd'), menu = document.querySelector('.hd-menu');
  if (hd && menu) {
    function setMenu(open) { hd.classList.toggle('open', open); menu.setAttribute('aria-expanded', open ? 'true' : 'false'); menu.textContent = open ? 'Close' : 'Menu'; }
    menu.addEventListener('click', function () { setMenu(!hd.classList.contains('open')); });
    hd.querySelectorAll('.hd-nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hd.classList.contains('open')) { setMenu(false); menu.focus(); } });
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el) {
    var to = +el.getAttribute('data-to'), from = +(el.getAttribute('data-from') || 0);
    if (reduce || !to) { el.textContent = to; return; }
    var start = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealer = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.count').forEach(countUp);
      revealer.unobserve(e.target);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal], .china-beats').forEach(function (el) { revealer.observe(el); });

  /* ---------- Services: keep the clicked row still while the exclusive accordion reflows ---------- */
  document.querySelectorAll('.sv-row').forEach(function (s) {
    s.addEventListener('click', function () {
      var before = s.getBoundingClientRect().top;
      requestAnimationFrame(function () {
        var d = s.getBoundingClientRect().top - before;
        if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' });
      });
    });
  });

  /* ---------- Scrollspy for the header nav ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.hd-nav a'));
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main > section').forEach(function (s) { spy.observe(s); });
})();
