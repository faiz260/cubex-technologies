(() => {
  document.documentElement.classList.add('js');
  if (window.cubexZoom) addEventListener('resize', window.cubexZoom);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)), mix = (a, b, t) => a + (b - a) * t;

  /* ---------- isometric blocks, same drawing as services.js ---------- */
  const U = 26, V = 15, H = 30;
  const at = (x, y, z) => [(x - y) * U, (x + y) * V - z * H];
  const poly = (c, pts) => `<polygon class="${c}" points="${pts.map((p) => p.map((n) => +n.toFixed(2)).join()).join(' ')}"/>`;
  const box = (x, y, z, w, d, h) =>
    poly('l', [at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z)]) +
    poly('r', [at(x + w, y + d, z + h), at(x + w, y, z + h), at(x + w, y, z), at(x + w, y + d, z)]) +
    poly('t', [at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)]);

  /* ---------- hero: 36 loose cells stack into one block on scroll ---------- */
  const hero = $('#hero'), nav = $('.nav'), art = $('#morph'), caps = $$('#cap span');
  const N = 6, HOT = new Set([8, 9, 14, 21, 27, 33]);
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const cells = [];
  for (let i = 0; i < 36; i++) {
    const gx = i % N, gy = i / N | 0, lay = i / 9 | 0, k = i % 9;
    cells.push({ i, hot: HOT.has(i), w: 0.3 + rnd() * 0.45, d: rnd() * 0.35, // d: when it leaves the sheet
      a: { x: (gx - 3) * 1.18 + (rnd() - 0.5) * 0.22, y: (gy - 3) * 1.18 + (rnd() - 0.5) * 0.22, z: rnd() < 0.3 ? rnd() * 0.7 : 0 },
      b: { x: (k % 3 - 1.5) * 1.5, y: ((k / 3 | 0) - 1.5) * 1.5, z: lay * 1.3 - 1.3 } });
  }
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function draw(p) {
    const list = cells.map((c) => {
      // the bottom layer settles first, so nothing passes through a finished block
      const s = (c.i / 9 | 0) * 0.13 + c.d * 0.3, t = ease(clamp((p * 1.02 - s) / 0.48));
      const size = mix(1.06, 1.5, t), h = mix(0.16, 1.3, t);
      return { c, t, size, h, x: mix(c.a.x, c.b.x, t), y: mix(c.a.y, c.b.y, t), z: mix(c.a.z, c.b.z, t) + Math.sin(t * Math.PI) * 2.2 };
    }).sort((a, b) => (a.x + a.y + a.size + a.z * 1.05) - (b.x + b.y + b.size + b.z * 1.05));
    art.innerHTML = list.map(({ c, t, size, h, x, y, z }) => {
      const ink = t < 0.6 ? `<g style="opacity:${(1 - t / 0.6).toFixed(2)}">${poly('ink', [at(x + 0.18, y + 0.44, z + h), at(x + 0.18 + c.w, y + 0.44, z + h), at(x + 0.18 + c.w, y + 0.6, z + h), at(x + 0.18, y + 0.6, z + h)])}</g>` : '';
      return `<g class="${c.hot ? 'hot' : ''}">${box(x, y, z, size, size, h)}${ink}</g>`;
    }).join('');
    const k = p < 0.25 ? 0 : p < 0.8 ? 1 : 2;
    caps.forEach((e, i) => e.classList.toggle('is-on', i === k));
  }
  let pinned = false, span = 1, goal = 0, now = 0, raf = 0;
  const tick = () => { raf = 0; now = reduce || Math.abs(goal - now) < 0.002 ? goal : now + (goal - now) * 0.16; draw(now); if (now !== goal) raf = requestAnimationFrame(tick); };
  const onScroll = () => { goal = pinned ? clamp(scrollY / span / 0.88) : 1; if (goal !== now && !raf) raf = requestAnimationFrame(tick); };
  function layout() {
    const Z = parseFloat(document.documentElement.style.zoom) || 1, top = nav.offsetHeight, h = innerHeight / Z - top;
    const f = $('#heroFit'); f.style.zoom = ''; const k = Math.min(1, h / f.offsetHeight);
    f.style.zoom = k < 1 && k >= 0.7 ? k : '';
    pinned = k >= 0.7; hero.classList.toggle('is-pinned', pinned);
    if (pinned) {
      span = Math.max(700, innerHeight * 1.3); // screen px
      hero.style.setProperty('--pin-top', top + 'px'); hero.style.setProperty('--pin-h', h + 'px'); hero.style.setProperty('--pin-span', span / Z + 'px');
    }
    onScroll();
  }
  addEventListener('scroll', onScroll, { passive: true });
  let lw = 0; // phones resize the window when the address bar hides; only a width change re-measures there
  addEventListener('resize', () => { if (innerWidth === lw && innerWidth < 1000) return; lw = innerWidth; layout(); });
  draw(0); layout(); if (document.fonts) document.fonts.ready.then(layout);

  /* ---------- boxy pattern behind the blue visuals, same as services.js ---------- */
  function drawBoxy() {
    $$('.boxy').forEach((el, n) => {
      const W = el.clientWidth, Hh = el.clientHeight, a = 34, b = 19.6; let s = 31 + n * 977, o = '';
      const r1 = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let r = 0; r * b < Hh + 120; r++) for (let c = -1; c * a * 2 < W + a * 2; c++) {
        const x = c * a * 2 + (r % 2 ? a : 0), y = r * b, k = r1(), k2 = r1();
        const u = x / W, v = y / Hh, d = n % 2 ? Math.abs(u - v) : Math.abs(u + v - 1), up = k < 0.02 + d * d * 0.8, q = (h) => [[x, y - b - h], [x + a, y - h], [x, y + b - h], [x - a, y - h]];
        if (!up) { o += poly('flat', q(0)); continue; }
        const h = 14 + Math.round(k2 * 3) * 17;
        o += `<g class="${k2 > 0.55 ? 'bb' : ''}" style="--t:${(2.6 + k2 * 2).toFixed(1)}s;--o:-${(k * 9).toFixed(1)}s">${poly('l', [[x - a, y - h], [x, y + b - h], [x, y + b + 14], [x - a, y + 14]])}${poly('r', [[x + a, y - h], [x, y + b - h], [x, y + b + 14], [x + a, y + 14]])}${poly('t', q(h))}</g>`;
      }
      el.innerHTML = o;
    });
  }
  drawBoxy();
  let bw = innerWidth; addEventListener('resize', () => { if (innerWidth !== bw) { bw = innerWidth; drawBoxy(); } });

  /* ---------- what we build ---------- */
  const tabs = $$('.wb [role=tab]'), panels = $$('.wb [role=tabpanel]');
  const pick = (i) => { tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; }); panels.forEach((p, k) => p.classList.toggle('is-on', k === i)); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    // only a real mouse move switches, not the page scrolling under a resting cursor
    t.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && !panels[i].classList.contains('is-on')) pick(i); });
    t.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + tabs.length) % tabs.length; pick(j); tabs[j].focus(); });
  });

  /* ---------- signs: one slab fills per tick ---------- */
  const signs = $$('.sg__list button'), tower = $('#tower');
  tower.innerHTML = [0, 1, 2, 3, 4, 5].map((i) => `<g>${box(-1.5, -1.5, i * 0.95 - 0.5, 3, 3, 0.55)}</g>`).join('');
  const slabs = $$('g', tower);
  signs.forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const n = signs.filter((x) => x.getAttribute('aria-pressed') === 'true').length;
    slabs.forEach((g, i) => { g.classList.toggle('on', i < n); });
    $('#sgN').textContent = n + ' of 6';
    $('#sgT').textContent = !n ? 'Tap the ones you recognise.' : n < 3 ? 'It’s coping for now. Three or more suggests a problem.' : 'You’ve probably outgrown it. Bring the file to a free review.';
  }));

  /* ---------- buy or build, process ---------- */
  const flat = box(-1.5, -1.5, 0, 3, 3, 0.35);
  $('[data-vs=buy]').innerHTML = flat + box(-0.95, -0.95, 0.35, 1.9, 1.9, 1.5);
  const own = [[-1.5, -1.5, 1.7], [-0.5, -1.5, 1], [-1.5, -0.5, 0.6], [0.5, -1.5, 1.5], [-0.5, -0.5, 1.35], [-1.5, 0.5, 1.15], [0.5, -0.5, 0.55], [-0.5, 0.5, 0.4], [0.5, 0.5, 0.85]];
  $('[data-vs=build]').innerHTML = flat + own.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y, h]) => box(x, y, 0.35, 1, 1, h)).join('');
  $$('[data-step]').forEach((el) => {
    const n = +el.dataset.step; let o = '';
    for (let i = 0; i < n; i++) o += `<g class="${i === n - 1 ? 'hot' : ''}" style="--i:${n + i}">${box(-1.5, -1.5, i * 0.8 - 1.35, 3, 3, 0.8)}</g>`;
    el.innerHTML = o;
  });

  /* ---------- scroll reveal, FAQ, footer ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('[data-reveal]').forEach((e) => io.observe(e));
  $$('.qa__q').forEach((b) => b.addEventListener('click', () => {
    const qa = b.parentElement, open = !qa.classList.contains('is-open');
    $$('.qa').forEach((x) => { x.classList.remove('is-open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
    if (open) { qa.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
  }));
  const strip = $('.footer__strip'), fit = () => { strip.style.zoom = ''; const w = strip.parentElement.clientWidth - parseFloat(getComputedStyle(strip.parentElement).paddingLeft) * 2; strip.style.zoom = w < 700 ? w / 720 : ''; };
  fit(); addEventListener('resize', fit);
})();
