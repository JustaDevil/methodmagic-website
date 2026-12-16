/* Why us, quiet versions: draws the small wishlist chart, numbers the cards,
   and plays each version once when it scrolls into view. */
(function () {
  // PLACEHOLDER campaign: weekly wishlist gains in thousands (385K over 40 weeks).
  // Replace with a real campaign before this ships.
  const GAINS = [1, 1, 1.5, 18, 8, 4, 3, 2.5, 2, 2,
    5, 5.5, 6, 6, 6.5, 6.5, 7, 7,
    26, 15, 9, 8, 7.5, 7, 7, 7, 7,
    48, 22, 10, 8, 8, 8, 8, 9, 10, 12,
    14, 18, 24];
  const CUM = [];
  GAINS.reduce((s, g, i) => (CUM[i] = s + g), 0);
  const TOTAL = CUM[CUM.length - 1];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

  // Bars: one per sample, heights snapped to a 4-unit pixel grid
  document.querySelectorAll('.ws-bars').forEach((svg) => {
    const n = +svg.dataset.bars || 20;
    const H = 96, W = n * 8;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    for (let i = 0; i < n; i++) {
      const v = CUM[Math.round(((i + 1) / n) * CUM.length) - 1];
      const h = Math.max(4, Math.round(((v / TOTAL) * H) / 4) * 4);
      const last = i === n - 1;
      const r = el('rect', { x: i * 8, y: H - h, width: 6, height: h, fill: last ? '#ffd24a' : 'rgba(238,239,245,0.78)' });
      r.style.setProperty('--i', i);
      svg.appendChild(r);
    }
  });

  // Step line: the cumulative curve, drawn in square pixel steps
  document.querySelectorAll('.ws-step').forEach((svg) => {
    const W = 400, H = 112, sx = W / CUM.length;
    svg.setAttribute('viewBox', `0 -4 ${W} ${H + 8}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    let d = `M0 ${H}`, y0 = H;
    CUM.forEach((v, i) => {
      const y = H - Math.round(((v / TOTAL) * H) / 4) * 4;
      d += ` H${Math.round(i * sx)} V${y}`;
      y0 = y;
    });
    d += ` H${W}`;
    const area = el('path', { class: 'ws-area', d: d + ` V${H} H0 Z` });
    const line = el('path', { d });
    svg.append(area, line);
    const len = Math.ceil(line.getTotalLength() * 3);
    line.style.setProperty('--len', len);
    svg.appendChild(el('rect', { x: W - 6, y: y0 - 3, width: 6, height: 6, fill: '#ffd24a' }));
  });

  document.querySelectorAll('.wsh-card, .wsl-cols li').forEach((c, i, all) => {
    const sib = [...c.parentElement.children];
    c.style.setProperty('--n', sib.indexOf(c));
  });
  document.querySelectorAll('.wsh-launches i').forEach((c, i) => c.style.setProperty('--i', i));

  const count = (node) => {
    const to = +node.dataset.to, t0 = performance.now(), dur = 1200;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      node.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      e.target.querySelectorAll('.ws-chart').forEach((c) => c.classList.add('is-in'));
      e.target.querySelectorAll('.ws-count').forEach(count);
      io.unobserve(e.target);
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.ws-v').forEach((v) => io.observe(v));

  // options page: #hand, #plaque, #line
  const pick = () => {
    const v = (location.hash || '#hand').slice(1);
    if (!['hand', 'plaque', 'line'].includes(v)) return;
    document.documentElement.dataset.why = v;
    document.querySelectorAll('.ws-switch a').forEach((a) => a.setAttribute('aria-current', a.hash === '#' + v));
  };
  pick();
  addEventListener('hashchange', () => { pick(); document.getElementById('why').scrollIntoView(); });
})();
