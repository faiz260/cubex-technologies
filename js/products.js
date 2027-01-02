(() => {
  const root = document.documentElement; root.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const zoomed = () => parseFloat(root.style.zoom) || 1;
  const setZ = () => { if (window.cubexZoom) window.cubexZoom(); root.style.setProperty('--z', zoomed()); };
  setZ(); addEventListener('resize', setZ);

  /* ---------- isometric blocks, same drawing as the other pages ---------- */
  const U = 26, V = 15, H = 30;
  const at = (x, y, z) => [(x - y) * U, (x + y) * V - z * H];
  const poly = (c, pts) => `<polygon class="${c}" points="${pts.map((p) => p.map((n) => +n.toFixed(2)).join()).join(' ')}"/>`;
  const box = (x, y, z, w, d, h) =>
    poly('l', [at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z)]) +
    poly('r', [at(x + w, y + d, z + h), at(x + w, y, z + h), at(x + w, y, z), at(x + w, y + d, z)]) +
    poly('t', [at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)]);
  const P = (...a) => at(...a).map((n) => n.toFixed(1)).join(' ');
  const line = (...p) => `<path class="ln" d="M${p.map((q) => P(...q)).join('L')}"/>`;
  const hot = (s) => `<g class="hot">${s}</g>`;

  /* ---------- the four products as objects ---------- */
  const bubble = (x, y, z, w, h, tail) => box(x, y, z, w, 0.4, h) + `<path class="l" d="M${P(x + tail, y + 0.4, z + 0.01)}L${P(x + tail, y + 0.4, z - 0.5)}L${P(x + tail + 0.55, y + 0.4, z + 0.01)}"/>` +
    line([x + 0.35, y + 0.4, z + h - 0.45], [x + w - 0.4, y + 0.4, z + h - 0.45]) + line([x + 0.35, y + 0.4, z + h - 0.85], [x + w - 1.1, y + 0.4, z + h - 0.85]);
  const OBJ = {
    // a month of days on a slab
    touros: () => { let o = box(-2, -2, -0.5, 4, 4, 0.5); const on = [0, 1, 2, 4, 5, 6, 8, 9, 13]; for (let s = 0; s < 7; s++) for (let x = 0; x < 4; x++) { const y = s - x; if (y < 0 || y > 3) continue; const i = y * 4 + x, h = on.includes(i); o += (h ? hot : (q) => q)(box(-1.78 + x * 0.92, -1.78 + y * 0.92, 0, 0.78, 0.78, i === 6 ? 1.1 : h ? 0.5 : 0.18)); } return o; },
    qasid: () => hot(bubble(-0.6, -1.5, 1.3, 2.7, 1.4, 1.7)) + bubble(-1.9, 0.5, 0.25, 2.7, 1.4, 0.35),
    masjid: () => { const [cx, cy] = at(0, 0, 1.2), r = 38; return box(-2, -2, -0.35, 4, 4, 0.35) + box(1.05, -1.85, 0, 0.6, 0.6, 3) + hot(box(1, -1.9, 3, 0.7, 0.7, 0.25)) +
      box(-1.45, -1.45, 0, 2.9, 2.9, 1.2) + `<path class="dm" d="M${cx - r} ${cy}C${cx - r - 6} ${cy - 34} ${cx - 12} ${cy - 46} ${cx} ${cy - 66}C${cx + 12} ${cy - 46} ${cx + r + 6} ${cy - 34} ${cx + r} ${cy}A${r} ${r * 0.56} 0 0 1 ${cx - r} ${cy}Z"/>` +
      `<path style="fill:#0052df" d="M${P(-0.4, 1.45, 0)}L${P(-0.4, 1.45, 0.55)}Q${P(-0.35, 1.45, 0.85)} ${P(0, 1.45, 1)}Q${P(0.35, 1.45, 0.85)} ${P(0.4, 1.45, 0.55)}L${P(0.4, 1.45, 0)}Z"/>`; },
    // an invoice that isn't there yet
    wasil: () => `<g class="gh">${box(-2, -2, -0.35, 4, 4, 0.35)}${box(-1.15, -0.2, 0, 2.3, 0.35, 3)}${[2.5, 2.05, 1.6].map((z, i) => line([-0.8, 0.15, z], [[0.1, 0.8, 0.5][i], 0.15, z])).join('')}${line([0, 0.15, 0.5], [0.8, 0.15, 0.5])}</g>`,
    bot: () => box(-2, -2, -0.35, 4, 4, 0.35) + box(-1.5, -1.5, 0, 1.3, 1.3, 1) + box(0.2, 0.2, 0, 1.3, 1.3, 1) + hot(box(-0.65, -0.65, 1.35, 1.3, 1.3, 1)),
    erp: () => [0, 1, 2].map((i) => (i === 1 ? hot : (q) => q)(box(-1.7, -1.7, i * 0.95 - 0.3, 3.4, 3.4, 0.55))).join(''),
  };
  const put = (el, k) => { el.setAttribute('viewBox', '-112 -98 224 168'); el.innerHTML = OBJ[k](); };
  $$('[data-obj]').forEach((e) => { e.setAttribute('aria-hidden', 'true'); put(e, e.dataset.obj); });
  $$('#street li,.pc').forEach((e) => e.style.setProperty('--i', [...e.parentNode.children].indexOf(e)));

  /* ---------- blue boxy pattern ---------- */
  function drawBoxy() {
    $$('.boxy').forEach((el, n) => {
      const W = el.clientWidth, Hh = el.clientHeight, a = 34, b = 19.6; let s = 31 + n * 977, o = '';
      const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let r = 0; r * b < Hh + 120; r++) for (let c = -1; c * a * 2 < W + a * 2; c++) {
        const x = c * a * 2 + (r % 2 ? a : 0), y = r * b, k = rnd(), k2 = rnd(), u = x / W, v = y / Hh, d = n % 2 ? Math.abs(u - v) : Math.abs(u + v - 1);
        const q = (h) => [[x, y - b - h], [x + a, y - h], [x, y + b - h], [x - a, y - h]];
        if (k >= 0.02 + d * d * 0.8) { o += poly('flat', q(0)); continue; }
        const h = 14 + Math.round(k2 * 3) * 17;
        o += `<g class="${k2 > 0.55 ? 'bb' : ''}" style="--t:${(2.6 + k2 * 2).toFixed(1)}s;--o:-${(k * 9).toFixed(1)}s">${poly('l', [[x - a, y - h], [x, y + b - h], [x, y + b + 14], [x - a, y + 14]])}${poly('r', [[x + a, y - h], [x, y + b - h], [x, y + b + 14], [x + a, y + 14]])}${poly('t', q(h))}</g>`;
      }
      el.innerHTML = o;
    });
  }
  drawBoxy(); let bw = innerWidth; addEventListener('resize', () => { if (innerWidth !== bw) { bw = innerWidth; drawBoxy(); } });

  /* ---------- listing: covered cards step back ---------- */
  const cards = $$('.pc');
  const stack = () => cards.forEach((c, i) => {
    const n = cards[i + 1]; if (!n || reduce) return;
    const on = getComputedStyle(c).position === 'sticky', h = c.offsetHeight * zoomed();
    const t = on ? clamp(1 - (n.getBoundingClientRect().top - c.getBoundingClientRect().top - 14) / h) : 0;
    c.firstElementChild.style.transform = t ? `scale(${(1 - t * 0.05).toFixed(4)})` : '';
  });

  /* ---------- listing: which one ---------- */
  const obj = $('#whObj');
  if (obj) {
    const links = $$('.wh__list a'); let cur = '';
    const show = (a) => { if (a.dataset.k === cur) return; cur = a.dataset.k; links.forEach((l) => l.classList.toggle('is-on', l === a)); put(obj, cur); obj.classList.remove('sw'); void obj.getBoundingClientRect(); obj.classList.add('sw'); };
    links.forEach((a) => { a.addEventListener('pointerenter', () => show(a)); a.addEventListener('focus', () => show(a)); }); show(links[0]);
  }

  /* ---------- tourOS: screenshot lies back, then stands up ---------- */
  const tilt = $('#tilt');
  const stand = () => { if (tilt && !reduce) tilt.style.setProperty('--p', clamp(scrollY / (innerHeight * 0.45)).toFixed(3)); };

  /* ---------- tourOS: a month, sideways ---------- */
  const track = $('#moTrack'), nav = $('.nav'); let pinned = false, start = 0, span = 1, dist = 0, place = () => {};
  if (track) {
    const row = $('#moRow'), steps = [...row.children], cal = $('#cal');
    cal.innerHTML = '<i></i>'.repeat(30); const days = [...cal.children];
    const mark = (f) => { const k = Math.min(steps.length - 1, Math.floor(f * steps.length)); steps.forEach((s, i) => s.classList.toggle('is-on', i === k)); const d = Math.round(f * 29); days.forEach((e, i) => { e.classList.toggle('on', i <= d); e.classList.toggle('now', i === d); }); };
    place = () => { if (!pinned) return; const f = clamp((scrollY - start) / span); row.style.transform = `translate3d(${-dist * clamp((f - 0.06) / 0.88)}px,0,0)`; mark(f); };
    const layout = () => {
      const Z = zoomed(), top = nav.offsetHeight, h = innerHeight / Z - top, fit = $('#moFit');
      track.classList.add('is-pinned'); fit.style.zoom = ''; row.style.transform = '';
      const k = Math.min(1, h / fit.offsetHeight); fit.style.zoom = k < 1 && k >= 0.7 ? k : '';
      pinned = k >= 0.7 && !reduce; track.classList.toggle('is-pinned', pinned);
      if (!pinned) { mark(0); return; } // plain sideways list
      dist = Math.max(0, row.scrollWidth - fit.clientWidth); span = Math.max(innerHeight * 1.8, dist * Z * 1.15);
      track.style.setProperty('--pin-top', top + 'px'); track.style.setProperty('--pin-h', h + 'px'); track.style.setProperty('--pin-span', span / Z + 'px');
      let y = 0; for (let e = track; e; e = e.offsetParent) y += e.offsetTop;
      start = (y - top) * Z; place();
    };
    let lw = 0; addEventListener('resize', () => { if (innerWidth === lw && innerWidth < 1000) return; lw = innerWidth; layout(); });
    layout(); if (document.fonts) document.fonts.ready.then(layout); addEventListener('load', layout);
  }

  /* ---------- tourOS: floors ---------- */
  const fl = $('#floors');
  if (fl) {
    fl.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g class="${i < 4 ? 'ok' : 'no'}" data-f="${i}">${box(-2, -2, i * 0.92 - 0.3, 4, 4, 0.62)}</g>`).join('');
    const all = $$('[data-f]', $('.lv')), sel = (f) => { fl.classList.toggle('pick', f !== null); all.forEach((e) => e.classList.toggle('sel', e.dataset.f === f)); };
    all.forEach((e) => { e.addEventListener('pointerenter', () => sel(e.dataset.f)); e.addEventListener('pointerleave', () => sel(null)); });
  }

  /* ---------- tourOS: who sees what ---------- */
  const sal = $('#sal');
  if (sal) {
    const b = $$('.who button'), set = (i) => { b.forEach((x, k) => x.setAttribute('aria-pressed', k === i)); sal.classList.toggle('staff', i === 0); $('.ui__h', sal).textContent = i ? 'October salaries, everyone' : 'October salaries'; $('#salT').textContent = i ? 'Second sign-in done' : 'Only your own pay is shown'; $$('[data-h] b', sal).forEach((e) => e.setAttribute('aria-hidden', i === 0)); };
    b.forEach((x, i) => x.addEventListener('click', () => set(i))); set(0);
  }
  $$('[data-sty]').forEach((e) => { const n = +e.dataset.sty, f = (i) => box(-1.5, -1.5, i * 0.72 - 0.5, 3, 3, 0.5); e.innerHTML = n === 1 ? f(0) : n === 2 ? hot(f(0)) : hot(f(0)) + `<g class="gh">${f(1)}${f(2)}</g>`; });

  const onScroll = () => { stack(); stand(); place(); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- reveal, FAQ, footer ---------- */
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
