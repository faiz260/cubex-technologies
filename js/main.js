(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- wide screens: scale the whole 1440 design up (zoom is set in <head>) ---------- */
  if (window.cubexZoom) addEventListener('resize', window.cubexZoom);
  const zoom = () => parseFloat(document.documentElement.style.zoom) || 1;
  // Chrome/Firefox report element rects in screen px under zoom, Safari in CSS px; this maps a rect value to screen px
  const rectK = () => {
    const z = zoom(), n = document.querySelector('.nav');
    if (z === 1 || !n || !n.offsetHeight) return 1;
    const r = n.getBoundingClientRect().height / n.offsetHeight;
    return Math.abs(r - z) < Math.abs(r - 1) ? 1 : z;
  };
  const navCss = () => { const n = document.querySelector('.nav'); return n ? n.offsetHeight : 0; };

  /* ---------- fit fixed-size artwork to narrow screens ---------- */
  // Each artwork is drawn at its Figma size; on smaller screens it is scaled down to the column width.
  const FIT = [
    ['.grid-panel', () => [560, 448], 'center'],
    ['#stack', () => (innerWidth > 1240 ? [520, 640] : [360, 640]), 'center', () => {
      // on short phones shrink the stack so text + stack fit on screen and the section can pin
      if (innerWidth > 1240) return Infinity;
      const navEl = document.querySelector('.nav'), c = document.querySelector('.how__content');
      return Math.max(220, innerHeight - (navEl ? navEl.offsetHeight : 0) - (c ? c.offsetHeight : 0) - 40 - 24);
    }],
    ['#chaos', () => (innerWidth <= 700 ? [520, 1200] : [1216, 520]), 'center'],
    ['#ppanel', () => [1216, 640], 'center'],
    ['.svc__art', () => [405, 260], 'center'],
    ['.footer__strip', () => [1216, 138], 'left'],
    ['.fit__grid', () => (innerWidth > 1240 ? [1112, 792] : null), 'center', () => innerHeight / zoom() - navCss() - 32],
  ];
  const fits = [];
  FIT.forEach(([sel, size, align, maxH]) => document.querySelectorAll(sel).forEach((el) => {
    const box = document.createElement('div');
    box.className = 'fitbox fitbox--' + el.className.split(' ')[0];
    el.parentNode.insertBefore(box, el); box.appendChild(el);
    fits.push({ el, box, size, align, maxH });
  }));
  function layoutFit() {
    fits.forEach(({ el, box, size, align, maxH }) => {
      const sz = size();
      if (!sz) { el.style.width = el.style.height = el.style.transform = el.style.marginLeft = ''; box.style.height = ''; return; }
      const [w, h] = sz;
      const s = Math.min(1, box.clientWidth / w, maxH ? maxH() / h : 1);
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.style.transformOrigin = '0 0';
      el.style.transform = s < 1 ? `scale(${s})` : '';
      el.style.marginLeft = align === 'center' ? Math.max(0, (box.clientWidth - w * s) / 2) + 'px' : '';
      box.style.height = h * s + 'px';
    });
  }
  layoutFit();
  addEventListener('resize', layoutFit);

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.id === 'chaos') e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('[data-reveal], [data-reveal-group]').forEach((el, i) => {
    if (el.matches('.fcard,.fph,.fhub')) el.style.transitionDelay = (i % 3) * 90 + 'ms';
    io.observe(el);
  });
  document.querySelectorAll('[data-reveal-group] > *').forEach((el, i) => (el.style.transitionDelay = (i % 3) * 90 + 'ms'));

  /* ---------- hero block grid ---------- */
  const SVG = 'http://www.w3.org/2000/svg';
  const W = 32, H = 18, T = 4, CUBE = 34, N = 8, ORX = 280, ORY = 96;
  const stage = document.getElementById('blockStage');
  const countEl = document.getElementById('blockCount');
  const cells = [];
  const placed = new Set(['3,3', '4,3', '3,4', '2,2']);
  let hover = null;

  const C = {
    top: '#FFFFFF', left: '#F1F1EF', right: '#E2E2E0', stroke: '#0B0B0D', hov: '#EEF1FF',
    bTop: '#5C6CFF', bLeft: '#2337FF', bRight: '#1520B8', bStroke: '#0A1070',
  };
  const mk = (n, a) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const poly = (pts, fill, stroke) => mk('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill, stroke, 'stroke-width': 1, 'stroke-linejoin': 'round' });

  // diamond with half-width W*s, half-height H*s centred at (cx,cy); slab of thickness t beneath it
  function slab(g, cx, cy, s, t, top, left, right, stroke, lift = 0) {
    const w = W * s, h = H * s, y = cy - lift;
    g.appendChild(poly([[cx - w, y], [cx, y + h], [cx, y + h + t], [cx - w, y + t]], left, stroke));
    g.appendChild(poly([[cx + w, y], [cx, y + h], [cx, y + h + t], [cx + w, y + t]], right, stroke));
    g.appendChild(poly([[cx, y - h], [cx + w, y], [cx, y + h], [cx - w, y]], top, stroke));
  }

  const svg = mk('svg', { width: 560, height: 448, viewBox: '0 0 560 448', style: 'position:absolute;inset:0;overflow:visible;pointer-events:none' });
  stage.appendChild(svg);

  const order = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) order.push([r, c]);
  order.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);

  const lift = {}; // animated vertical lift for hover per cell
  order.forEach(([r, c], i) => {
    const g = mk('g', { class: 'gtile' });
    g.style.setProperty('--d', (r + c) * 0.03 + 's');
    g.setAttribute('style', `--d:${(r + c) * 0.03}s;animation:tileIn .7s cubic-bezier(.22,.8,.24,1) both;animation-delay:${(r + c) * 0.03}s;transform-box:fill-box`);
    g.style.width = 'auto'; g.style.height = 'auto'; g.style.position = 'static';
    svg.appendChild(g);
    cells.push({ r, c, g, cx: ORX + (c - r) * W, cy: ORY + (r + c) * H, lift: 0, target: 0, drop: 0, key: r + ',' + c });
  });

  function draw(cell) {
    const { g, cx, cy, key } = cell;
    g.textContent = '';
    const s = 0.94;
    if (placed.has(key)) {
      const y = cy - cell.drop; // tile surface y; cube rises above it
      const w = W * s, h = H * s, yt = y - CUBE;
      g.appendChild(poly([[cx - w, yt], [cx, yt + h], [cx, y + h], [cx - w, y]], C.bLeft, C.bStroke));
      g.appendChild(poly([[cx + w, yt], [cx, yt + h], [cx, y + h], [cx + w, y]], C.bRight, C.bStroke));
      g.appendChild(poly([[cx, yt - h], [cx + w, yt], [cx, yt + h], [cx - w, yt]], C.bTop, C.bStroke));
      g.removeAttribute('transform');
    } else {
      g.removeAttribute('transform');
      slab(g, cx, cy, s, T + cell.lift * 0.35, cell.target ? C.hov : C.top, C.left, C.right, C.stroke, cell.lift);
    }
  }
  cells.forEach(draw);

  function setCount() {
    if (countEl) countEl.textContent = String(placed.size).padStart(2, '0');
  }

  // easing loops
  let raf = 0;
  function tick() {
    let busy = false;
    cells.forEach((cell) => {
      const dl = cell.target - cell.lift;
      if (Math.abs(dl) > 0.05) { cell.lift += dl * 0.28; busy = true; } else cell.lift = cell.target;
      if (cell.drop !== 0 || cell.vel) {
        // bouncy drop: spring toward 0
        cell.vel = (cell.vel || 0) - cell.drop * 0.22;
        cell.vel *= 0.78;
        cell.drop += cell.vel;
        if (Math.abs(cell.drop) < 0.2 && Math.abs(cell.vel) < 0.2) { cell.drop = 0; cell.vel = 0; } else busy = true;
      }
      if (busy || cell._dirty) { draw(cell); cell._dirty = false; }
    });
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function pick(e) {
    const rect = stage.getBoundingClientRect();
    const sx = 560 / rect.width;
    const x = (e.clientX - rect.left) * sx, y = (e.clientY - rect.top) * sx;
    // inverse isometric projection onto the tile plane, then find the cell
    const dx = x - ORX, dy = y - ORY;
    const c = Math.round((dx / W + dy / H) / 2 - 0 );
    const r = Math.round((dy / H - dx / W) / 2);
    if (r < 0 || c < 0 || r >= N || c >= N) return null;
    return cells.find((k) => k.r === r && k.c === c) || null;
  }
  function setHover(cell) {
    if (hover === cell) return;
    if (hover) { hover.target = 0; hover._dirty = true; }
    hover = cell;
    if (hover) { hover.target = 7; hover._dirty = true; }
    stage.style.cursor = cell ? 'pointer' : 'default';
    kick();
  }
  stage.addEventListener('pointermove', (e) => setHover(pick(e)));
  stage.addEventListener('pointerleave', () => setHover(null));
  stage.addEventListener('click', (e) => {
    const cell = pick(e);
    if (!cell) return;
    if (placed.has(cell.key)) { placed.delete(cell.key); cell.drop = 0; }
    else { placed.add(cell.key); cell.drop = reduce ? 0 : 60; cell.vel = 0; }
    cell._dirty = true;
    setCount();
    kick();
  });
  document.getElementById('blockClear')?.addEventListener('click', (e) => {
    e.stopPropagation();
    placed.clear();
    cells.forEach((c) => { c.drop = 0; c.vel = 0; c._dirty = true; draw(c); });
    setCount();
  });

  /* ---------- how it works stack ---------- */
  const STEPS = [
    ['01 · RECEIVE', 'Every request lands in one place.', 'WhatsApp messages, emails, forms and files are picked up as they arrive. AI reads each one, pulls out the names, amounts and dates, and queues it for checking.'],
    ['02 · CHECK', 'AI checks it against your records.', 'Each detail is matched with your customers, invoices and orders. Anything missing, duplicated or different is flagged with the reason, so nobody digs through spreadsheets.'],
    ['03 · APPROVE', 'Your team makes the final call.', 'Matched items arrive ready to approve. Exceptions go to the right person with the message and record side by side, and nothing moves forward until someone signs off.'],
    ['04 · SAVE', 'Saved, confirmed and easy to trace.', 'Approved entries are written to your system and the customer gets a confirmation. Every action is logged, so you can always see who approved what, and when.'],
  ];
  const stack = document.getElementById('stack');
  const content = document.querySelector('.how__content');
  const kicker = document.getElementById('stepKicker'), title = document.getElementById('stepTitle'), text = document.getElementById('stepText');
  const layers = [...stack.querySelectorAll('.layer')].sort((a, b) => a.dataset.layer - b.dataset.layer);
  const tags = [...stack.querySelectorAll('.stack__tag')];
  let step = -1, swapT = 0;

  function setStep(i) {
    if (i === step) return;
    const first = step === -1;
    step = i;
    layers.forEach((l, k) => l.classList.toggle('is-active', k === i));
    tags.forEach((t, k) => t.classList.toggle('is-active', k === i));
    const apply = () => {
      kicker.textContent = STEPS[i][0]; title.textContent = STEPS[i][1]; text.textContent = STEPS[i][2];
      content.classList.remove('is-swap');
    };
    clearTimeout(swapT);
    if (first || reduce) apply();
    else { content.classList.add('is-swap'); swapT = setTimeout(apply, 260); }
  }
  setStep(0);

  // Pinned scroll: the section sticks while the user scrolls through the four steps,
  // then releases to the next section. Desktop layout only; smaller screens use the tags.
  const how = document.getElementById('how');
  const body = how.querySelector('.how__body');
  const nav = document.querySelector('.nav');
  const STEP_PX = () => Math.max(320, innerHeight * 0.6); // scroll distance per step
  let pinned = false, startY = 0, span = 0, afterPin = () => {};
  function layoutPin() {
    // reserve room for the longest step text so the layout doesn't jump between steps
    content.style.minHeight = '';
    const cur = [kicker.textContent, title.textContent, text.textContent];
    let maxC = 0;
    STEPS.forEach((st) => { kicker.textContent = st[0]; title.textContent = st[1]; text.textContent = st[2]; maxC = Math.max(maxC, content.offsetHeight); });
    [kicker.textContent, title.textContent, text.textContent] = cur;
    content.style.minHeight = maxC + 'px';
    layoutFit();
    const navH0 = nav ? nav.offsetHeight : 0, Z = zoom(), vh = innerHeight / Z;
    how.classList.remove('is-pinned');
    pinned = innerWidth > 1240 || body.offsetHeight + navH0 + 16 <= vh;
    how.classList.toggle('is-pinned', pinned);
    if (!pinned) { how.style.removeProperty('--how-span'); afterPin(); return; }
    const navH = nav ? nav.offsetHeight : 0;
    // centre the stack and copy in the space below the nav while pinned
    const top = Math.round(navH + Math.max(0, (vh - navH - body.offsetHeight) / 2));
    span = STEP_PX() * 4; // screen px of scrolling
    how.style.setProperty('--how-top', top + 'px');
    how.style.setProperty('--how-span', span / Z + 'px');
    how.classList.remove('is-pinned'); // measure the unpinned position
    startY = body.getBoundingClientRect().top * rectK() + scrollY - top * Z;
    how.classList.add('is-pinned');
    onScroll();
    afterPin(); // the next section moves when this one's scroll length changes
  }
  function onScroll() {
    if (!pinned) return;
    const p = Math.min(1, Math.max(0, (scrollY - startY) / span));
    setStep(Math.min(3, Math.floor(p * 4)));
  }
  tags.forEach((t) => t.addEventListener('click', () => {
    const i = +t.dataset.step;
    if (!pinned) return setStep(i);
    scrollTo({ top: startY + (span * (i + 0.5)) / 4, behavior: reduce ? 'auto' : 'smooth' });
  }));
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', layoutPin);
  addEventListener('load', layoutPin);
  if (document.fonts) { document.fonts.ready.then(layoutPin); document.fonts.addEventListener('loadingdone', () => requestAnimationFrame(layoutPin)); }
  setTimeout(layoutPin, 1200);
  layoutPin();

  /* ---------- who we build for: pinned, cards rise in one per scroll step ---------- */
  const fit = document.querySelector('.fit');
  const fitBox = fit.querySelector('.fitbox--fit__grid');
  const fcards = [...fit.querySelectorAll('.fcard')];
  let fitPinned = false, fitStart = 0, fitSpan = 0, fitShown = -1;
  function layoutFitPin() {
    fit.classList.remove('is-pinned');
    fitPinned = innerWidth > 1240 && !!fitBox;
    if (!fitPinned) { fcards.forEach((c) => c.classList.remove('is-up')); fitShown = -1; return; }
    const Z = zoom(), vh = innerHeight / Z, navH = navCss();
    const top = Math.round(navH + Math.max(0, (vh - navH - fitBox.offsetHeight) / 2));
    fitSpan = STEP_PX() * 4; // card 1 rises as the grid pins, then one card per step, then a hold with all four
    fit.style.setProperty('--fit-top', top + 'px');
    fit.style.setProperty('--fit-span', fitSpan / Z + 'px');
    fitStart = fitBox.getBoundingClientRect().top * rectK() + scrollY - top * Z;
    fit.classList.add('is-pinned');
    fitShown = -1;
    onFitScroll();
  }
  function onFitScroll() {
    if (!fitPinned) return;
    const p = (scrollY - fitStart) / fitSpan;
    const n = p < -0.02 ? 0 : Math.min(4, Math.floor(p * 4 + 0.02) + 1);
    if (n === fitShown) return;
    fitShown = n;
    fcards.forEach((c, i) => c.classList.toggle('is-up', i < n));
  }
  addEventListener('scroll', onFitScroll, { passive: true });
  afterPin = layoutFitPin;
  layoutFitPin();

  /* ---------- problem visual ---------- */
  const chaos = document.getElementById('chaos');
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    chaos.querySelectorAll('.receipts .tile').forEach((t, i) => (t.style.transitionDelay = 1.6 + i * 0.12 + 's'));
    chaos.querySelectorAll('.rrow').forEach((r, i) => (r.style.transitionDelay = 2 + i * 0.15 + 's'));
    chaos.querySelectorAll('.bubble').forEach((b, i) => (b.style.transitionDelay = 0.5 + i * 0.15 + 's'));
    chaos.classList.add('go');
    chaos.querySelectorAll('[data-count]').forEach((b) => {
      const to = +b.dataset.count; if (reduce) return;
      b.textContent = '0';
      setTimeout(() => {
        const t0 = performance.now();
        const f = (t) => { const k = Math.min(1, (t - t0) / 1100); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
        requestAnimationFrame(f);
      }, 1700);
    });
  }, { threshold: 0.35 }).observe(chaos);

  /* ---------- products tabs ---------- */
  const tabs = [...document.querySelectorAll('.ptab')];
  const shots = [...document.querySelectorAll('.shot')];
  let tab = 0, tabTimer = 0;
  function setTab(i, user) {
    tab = i;
    tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', k === i); });
    shots.forEach((s, k) => s.classList.toggle('is-on', k === i));
    if (user) { clearInterval(tabTimer); }
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => setTab(i, true)));
  // gentle 3D tilt on the glass frame
  const panel = document.getElementById('ppanel'), glass = document.getElementById('pglass');
  if (!reduce && matchMedia('(hover:hover)').matches) {
    panel.addEventListener('pointermove', (e) => {
      const r = panel.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      glass.style.transform = `translate(${x * -14}px,${y * -10}px)`;
    });
    panel.addEventListener('pointerleave', () => (glass.style.transform = ''));
  }

  /* ---------- process cards ---------- */
  const cards = [...document.querySelectorAll('.pcard')];
  cards.forEach((c) => c.addEventListener('mouseenter', () => cards.forEach((k) => k.classList.toggle('is-active', k === c))));
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    cards.forEach((c, i) => c.classList.toggle('is-active', i === 0));
  }, { threshold: 0.4 }).observe(document.getElementById('steps'));

  /* ---------- FAQ ---------- */
  document.querySelectorAll('.qa__q').forEach((b) => b.addEventListener('click', () => {
    const qa = b.parentElement, open = !qa.classList.contains('is-open');
    document.querySelectorAll('.qa').forEach((x) => { x.classList.remove('is-open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
    if (open) { qa.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
  }));
})();
