/* METHOD//MAGIC concept "The Split": vanilla JS, no dependencies. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Hero lens: the cursor reveals the magic inside the method ---------- */
  var hero = document.getElementById('hero');
  var magic = hero && hero.querySelector('.ht-magic');
  var lens = hero && hero.querySelector('.lens');
  if (hero && magic && lens) {
    var R = function () { return Math.max(64, Math.min(190, window.innerWidth * 0.13)); };
    var target = { x: 0, y: 0, r: 0 }, cur = { x: 0, y: 0, r: 0 };
    var pointerIn = false, t0 = performance.now(), raf = null, idleSince = 0;

    function center() {
      var hb = hero.getBoundingClientRect(), tb = magic.getBoundingClientRect();
      return { x: tb.left - hb.left + tb.width * 0.5, y: tb.top - hb.top + tb.height * 0.42, w: tb.width, h: tb.height };
    }
    function autopilot(now) {
      var c = center(), t = (now - t0) / 1000;
      var r = R() * 0.85;
      target.x = Math.max(r + 8, Math.min(hero.clientWidth - r - 8, c.x + Math.sin(t * 0.55) * c.w * 0.36));
      target.y = c.y + Math.sin(t * 1.1 + 0.6) * c.h * 0.28;
      target.r = R() * 0.85;
    }
    function paint() {
      var hb = hero.getBoundingClientRect(), tb = magic.getBoundingClientRect();
      var ox = tb.left - hb.left, oy = tb.top - hb.top;
      magic.style.setProperty('--mx', (cur.x - ox) + 'px');
      magic.style.setProperty('--my', (cur.y - oy) + 'px');
      magic.style.setProperty('--r', cur.r.toFixed(1) + 'px');
      hero.style.setProperty('--lx', cur.x.toFixed(1) + 'px');
      hero.style.setProperty('--ly', cur.y.toFixed(1) + 'px');
      hero.style.setProperty('--r', cur.r.toFixed(1) + 'px');
    }
    function tick(now) {
      if (!pointerIn && now - idleSince > 1400) autopilot(now);
      var k = pointerIn ? 0.2 : 0.06;
      cur.x += (target.x - cur.x) * k;
      cur.y += (target.y - cur.y) * k;
      cur.r += (target.r - cur.r) * 0.1;
      paint();
      raf = requestAnimationFrame(tick);
    }
    var c0 = center();
    cur.x = target.x = c0.x; cur.y = target.y = c0.y;

    if (reduce) {
      cur.r = R(); cur.x = c0.x - c0.w * 0.2; cur.y = c0.y; paint();
      window.addEventListener('resize', function () { var c = center(); cur.x = c.x - c.w * 0.2; cur.y = c.y; cur.r = R(); paint(); });
    } else {
      if (canHover) {
        hero.addEventListener('pointermove', function (e) {
          var hb = hero.getBoundingClientRect();
          var c = center(), r = R();
          var y = e.clientY - hb.top, top = c.y - c.h * 0.42, bot = top + c.h;
          var inBand = y > top - r * 0.6 && y < bot + r * 0.2;
          target.x = e.clientX - hb.left; target.y = Math.max(top, Math.min(bot - r * 0.4, y));
          target.r = inBand ? r : 0;
          pointerIn = inBand;
          if (!inBand) idleSince = performance.now() + 100000;
        });
        hero.addEventListener('pointerleave', function () { pointerIn = false; idleSince = performance.now(); });
      }
      // Only animate while the hero is on screen
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting && !raf) raf = requestAnimationFrame(tick);
          else if (!e.isIntersecting && raf) { cancelAnimationFrame(raf); raf = null; }
        });
      }).observe(hero);
    }
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el) {
    var to = +el.getAttribute('data-to');
    if (reduce || !to) { el.textContent = to; return; }
    var start = performance.now(), dur = 1100;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  /* ---------- Reveal on scroll ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('.count').forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal], .feature, .china-beats').forEach(function (el) { io.observe(el); });

  /* ---------- Scrollspy for the header nav ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.hd-nav a'));
  var spy = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) spy.observe(s); });
})();
