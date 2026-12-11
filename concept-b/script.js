{
  const services = [
    { t: 'Product evaluation', s: 'fit, positioning, approach', pos: '50% 30%', p: 'We do the work ourselves first: read the docs, play the build and compare it against the actual competing titles. That gives us the basis for positioning, audience fit and launch strategy. We know what works for players.' },
    { t: 'Go-to-market planning', s: 'one timeline, every beat', pos: '18% 40%', p: 'We turn the campaign into one operating plan: positioning, beat calendar, asset needs, budget, owners and KPIs. Every major milestone has a job to do. We know the events that work best, how to get there, and how to support them with creator campaigns and paid traffic.' },
    { t: 'Steam page conversion', s: '2% to 22% visit-to-wishlist', pos: '30% 20%', p: 'Steam is almost always the first conversion problem. We rebuild the capsule set, tags, copy, screenshots and page flow, then test the changes against wishlist behavior. We have taken pages from the low single digits up to 22% conversion when the product, the traffic and the offer line up.' },
    { t: 'Performance marketing', s: '$1 to $1.5 per wishlist', pos: '86% 40%', p: 'Media buying is still strategy-driven. We set the targets, run the logic and measure results daily, and all ad creative stays on brand. On strong-fit campaigns we get $1 to $1.5 per wishlist in the top markets, and build cohorts we retarget through playtests, demos, festivals and launches.' },
    { t: 'Asset production', s: 'trailers, cutdowns, shorts', pos: '62% 55%', p: 'We produce trailers, cutdowns, B-roll, shorts and social assets on a fast internal loop. For hero trailers, 3D key art and specialist work we bring in the right external partners, write the briefs, negotiate the budgets and get production moving.' },
    { t: 'Creator strategy', s: '$5 to $7 CPM, not $80 to $90', pos: '75% 25%', p: 'We handle creator selection, briefs, outreach, pricing, delivery and reporting. Our campaigns typically run around $5 to $7 CPM, where direct deals are often in the $80 to $90 CPM range.' },
    { t: 'Steam ops', s: 'submission to live', pos: '8% 60%', p: 'We run the whole Steam operating cycle, from page updates to playtests, demos, Next Fest, themed festivals, submission timing and launch. We know where to escalate when timing is critical and where the risks usually are.' },
    { t: 'Steam intelligence', s: 'what actually moves the funnel', pos: '40% 75%', p: 'Our Steam know-how comes from running dozens of real campaigns. We know how traffic behaves, where conversion is weak, which store parameters matter, and which changes actually move the funnel.' },
    { t: 'China market entrance', s: 'Bilibili and Douyin waves', pos: '24% 45%', p: 'Native language execution, cultural adaptation and Bilibili and Douyin creator waves timed to your campaign beats. The plan starts with how players in China discover games.' },
    { t: 'The full stack', s: 'one team, one outcome', pos: '50% 50%', p: 'We also cover localization, PR, regional strategy, partner coordination and launch support. One team answers for the commercial outcome, so decisions are quick and nothing falls between vendors.' }
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* Shot list (services) */
  const list = $('#shot-list'), panels = $('#shot-panels'), img = $('#shot-img');
  list.innerHTML = services.map((x, i) =>
    `<button class="shot" role="tab" id="tab-${i}" aria-controls="panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
      <span class="shot-t">${x.t}</span><span class="shot-s">${x.s}</span></button>`).join('');
  panels.innerHTML = services.map((x, i) =>
    `<div class="shot-panel" role="tabpanel" id="panel-${i}" aria-labelledby="tab-${i}" ${i ? 'hidden' : ''}>
      <h3>${x.t}</h3><p>${x.p}</p></div>`).join('');
  const tabs = $$('.shot', list);
  const frame = $('.shot-frame');
  let cur = 0;
  const grades = ['none', 'saturate(1.3)', 'hue-rotate(-12deg) saturate(1.2)', 'contrast(1.15) saturate(1.2)', 'grayscale(.4) contrast(1.2)', 'saturate(1.4) brightness(1.05)', 'hue-rotate(10deg)', 'grayscale(1) contrast(1.25)', 'sepia(.35) saturate(1.3)', 'none'];
  const setShot = i => {
    const fr = frame.style; fr.setProperty('--o', services[i].pos); fr.setProperty('--z', i === 9 ? 1.02 : (1.8 + (i % 3) * .35)); fr.setProperty('--g', grades[i]);
    img.style.objectPosition = services[i].pos;
  };
  const pick = (i, focus) => {
    if (i === cur) { if (focus) tabs[i].focus(); return; }
    tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1;
    $('#panel-' + cur).hidden = true;
    cur = i;
    tabs[i].setAttribute('aria-selected', 'true'); tabs[i].tabIndex = 0;
    $('#panel-' + i).hidden = false;
    setShot(i);
    frame.classList.remove('cut'); void frame.offsetWidth; frame.classList.add('cut');
    if (focus) tabs[i].focus();
  };
  setShot(0);
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('pointerenter', () => { if (fine.matches) pick(i); });
  });
  list.addEventListener('keydown', e => {
    const k = e.key; let n = null;
    if (k === 'ArrowDown' || k === 'ArrowRight') n = (cur + 1) % tabs.length;
    if (k === 'ArrowUp' || k === 'ArrowLeft') n = (cur - 1 + tabs.length) % tabs.length;
    if (k === 'Home') n = 0;
    if (k === 'End') n = tabs.length - 1;
    if (n !== null) { e.preventDefault(); pick(n, true); }
  });

  /* phone menu */
  const mb = $('.menu-btn'), menu = $('#menu');
  const setMenu = o => { mb.setAttribute('aria-expanded', o); menu.classList.toggle('open', o); $('#bar').classList.toggle('menu-open', o); };
  mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && mb.getAttribute('aria-expanded') === 'true') { setMenu(false); mb.focus(); } });

  /* Intro */
  requestAnimationFrame(() => root.classList.add('ready'));

  /* One clock: scroll-driven state */
  const bar = $('#bar'), tc = $('#tc');
  const reel = $('.reel'), cards = $$('[data-card]'), reelI = $('#reel-i'), reelP = $('#reel-p');
  const num = $('[data-count]'), meter = $('.meter');
  const navs = $$('[data-nav]');
  const secs = navs.map(a => $(a.getAttribute('href')));
  let lastY = scrollY, active = -1, ticking = false;
  const pad = n => String(n).padStart(2, '0');
  const ease = t => 1 - Math.pow(1 - t, 3);

  const frameFn = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const max = Math.max(1, root.scrollHeight - vh);
    /* timecode: the page as a 2:30 trailer at 24 fps */
    const f = Math.round((y / max) * 150 * 24);
    tc.textContent = `00:${pad(Math.floor(f / 1440))}:${pad(Math.floor(f / 24) % 60)}:${pad(f % 24)}`;
    /* bar steps aside on the way down */
    bar.classList.toggle('solid', y > 40);
    lastY = y;
    /* nav state */
    let on = -1;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < vh * 0.4 && r.bottom > vh * 0.4) on = i; });
    navs.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    /* reel */
    if (!reduce.matches) {
      const r = reel.getBoundingClientRect();
      const span = r.height - vh;
      const p = Math.min(1, Math.max(0, -r.top / span));
      const n = cards.length;
      const i = Math.min(n - 1, Math.floor(p * n));
      const local = p * n - i;
      if (i !== active) {
        cards.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('past', k < i); });
        active = i; reelI.textContent = i + 1;
      }
      reelP.style.transform = `scaleX(${p})`;
      if (cards[i].classList.contains('card-conv')) {
        const t = ease(Math.min(1, local * 1.5));
        num.textContent = Math.round(2 + 20 * t);
        meter.style.setProperty('--t', t);
      }
      cards[i].style.setProperty('--l', local);
    }
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frameFn); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  reduce.addEventListener('change', () => { active = -1; req(); });
  frameFn();

  /* reveals */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.h2, .mega:not(#h1), .sub, .china-copy, .why > div, .billing, .shots-grid, .end .acts').forEach(el => { el.classList.add('rv'); io.observe(el); });
}
