/* Services marquee options (preview only). Builds the strip for the option in
   html[data-mq] from the crawlable #marqueeText, and couples its speed to
   scrolling: a flick speeds the strip up, then it eases back to cruise. */
(function initMarqueeOptions() {
  const host = document.querySelector('.marquee');
  const seed = document.getElementById('marqueeText');
  if (!host || !seed) return;
  const phrases = seed.textContent.split('//').map((t) => t.trim()).filter(Boolean);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OPTIONS = [['now', 'Now'], ['sunline', 'Sunline'], ['tape', 'Tape'], ['led', 'LED sign']];
  const SPEED = { sunline: 46, tape: 60, led: 55 };   /* px per second at cruise */

  const root = document.createElement('div');
  root.className = 'mqx';
  root.setAttribute('aria-hidden', 'true');
  host.appendChild(root);

  function unit(frag) {
    phrases.forEach((text) => {
      const item = document.createElement('span');
      item.className = 'mqx-item';
      item.textContent = text;
      const sep = document.createElement('i');
      sep.className = 'mqx-spark';
      frag.append(item, sep);
    });
  }

  /* One lane = a track of two identical groups wide enough to fill the screen. */
  function lane(parent, cls, right) {
    const l = document.createElement('div');
    l.className = 'mqx-lane ' + (cls || '');
    const track = document.createElement('div');
    track.className = 'mqx-track' + (right ? ' is-right' : '');
    const group = document.createElement('div');
    group.className = 'mqx-group';
    track.appendChild(group);
    l.appendChild(track);
    parent.appendChild(l);
    const need = parent.getBoundingClientRect().width * 1.15 + 160;
    let guard = 0;
    do { unit(group); } while (group.offsetWidth < need && ++guard < 40);
    track.appendChild(group.cloneNode(true));
    return { track, width: group.offsetWidth };
  }

  /* 16-bit sun, drawn once at 64x32 and scaled up pixelated. */
  function drawSun(canvas) {
    const W = 64, H = 32;
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const cx = W / 2, cy = H + 2;
    const rings = [[30, '#3a170e', true], [25, '#55220f', true], [21, '#7a3418', false], [17, '#c2561f', false], [14, '#ff8a30', false], [11, '#ffb43c', false], [8, '#ffd24a', false]];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        let col = null;
        for (const [r, c, dither] of rings) {
          if (d <= r && (!dither || (x + y) % 2 === 0)) col = c;
        }
        /* retro horizon slits through the lower half of the disc */
        if (col && d <= 17 && (y === 26 || y === 29)) col = '#2a110b';
        if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      }
    }
  }

  let lanes = [];
  function build() {
    const mode = document.documentElement.dataset.mq;
    root.innerHTML = '';
    lanes = [];
    if (mode === 'now') return;
    const box = document.createElement('div');
    box.className = 'mqx-' + mode;
    root.appendChild(box);

    if (mode === 'sunline') {
      const sun = document.createElement('canvas');
      sun.className = 'mqx-sun';
      drawSun(sun);
      box.appendChild(sun);
      const a = lane(box, 'is-dim');
      const b = lane(box, 'is-lit');
      lanes.push(a, b);
    } else if (mode === 'tape') {
      lanes.push(lane(box, 'is-back', true));
      lanes.push(lane(box, 'is-front', false));
    } else if (mode === 'led') {
      const glow = document.createElement('div');
      glow.className = 'mqx-glow';
      box.appendChild(glow);
      const l = lane(glow);
      const pitch = parseFloat(getComputedStyle(box).getPropertyValue('--pitch')) || 5;
      l.track.style.setProperty('--mq-steps', Math.round(l.width / pitch));
      lanes.push(l);
    }
    const speed = SPEED[mode] || 50;
    lanes.forEach((l) => l.track.style.setProperty('--mq-dur', (l.width / speed).toFixed(2) + 's'));
    /* tracks on the same strip share one clock so the lit and dim copies line up */
    requestAnimationFrame(() => {
      const anims = lanes.map((l) => l.track.getAnimations()[0]).filter(Boolean);
      if (anims.length > 1) anims.forEach((a) => { a.startTime = anims[0].startTime; });
    });
  }

  /* Scroll coupling: playbackRate follows scroll velocity, decays to 1.
     Tape also flips direction while you scroll back up. */
  let lastY = scrollY, boost = 0, dir = 1, onScreen = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(host);
  function tick() {
    const y = scrollY, dy = y - lastY;
    lastY = y;
    if (onScreen && lanes.length && !reduce) {
      boost += (Math.min(Math.abs(dy) * 0.18, 5) - boost) * (Math.abs(dy) * 0.18 > boost ? 0.35 : 0.06);
      if (Math.abs(dy) > 2) dir = dy > 0 ? 1 : -1;
      const mode = document.documentElement.dataset.mq;
      const rate = (1 + boost) * (mode === 'tape' ? dir : 1);
      lanes.forEach((l) => { const a = l.track.getAnimations()[0]; if (a && Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate = rate; });
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* Preview switcher */
  const sw = document.createElement('div');
  sw.className = 'mqx-switch';
  sw.innerHTML = '<span>Marquee</span>' + OPTIONS.map(([k, label]) => `<button type="button" data-k="${k}">${label}</button>`).join('');
  document.body.appendChild(sw);
  function set(k, scroll) {
    if (!OPTIONS.some(([o]) => o === k)) k = 'sunline';
    document.documentElement.dataset.mq = k;
    sw.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
    history.replaceState(null, '', '#' + k);
    build();
    if (scroll) host.scrollIntoView({ block: 'center' });
  }
  sw.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b.dataset.k, false); });
  set(location.hash.slice(1), false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
})();
