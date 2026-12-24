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
    ['.fit__grid', () => (innerWidth > 1240 ? [1112, 524] : null), 'center', () => {
      const head = document.querySelector('.fit__head');
      return innerHeight / zoom() - navCss() - 40 - (head ? head.offsetHeight + 56 : 0);
    }],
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

  /* ---------- hero: scattered isometric tiles ---------- */
  // Tiles sit on an isometric lattice around the centred copy. They bob gently on their own,
  // spring up on hover, and catch a falling block on click (click again to lift it off).
  (() => {
    const hero = document.getElementById('hero'), svg = document.getElementById('heroTiles');
    const copy = document.getElementById('heroCopy'), bg = hero && hero.querySelector('.hero__bg');
    if (!hero || !svg || !copy) return;
    const NS = 'http://www.w3.org/2000/svg';
    const C = { top: '#FFFFFF', left: '#F1F1EF', right: '#E2E2E0', line: '#0B0B0D', bTop: '#5C6CFF', bLeft: '#2337FF', bRight: '#1520B8', bLine: '#0A1070' };
    const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const P = (pts) => pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
    let tiles = [], placed = null, raf = 0, visible = true, t0 = performance.now(), last = t0, geo = null;

    function cubeEl(g) {
      const { w, h, cube } = geo, cw = w * 0.62, ch = h * 0.62;
      const el = mk('g', { class: 'cube' });
      el.append(
        mk('ellipse', { class: 'shadow', cx: 0, cy: h * 0.15, rx: cw * 1.05, ry: ch * 1.05, fill: '#0b0b0d', opacity: 0 }),
        mk('g', { class: 'body' }),
      );
      el.lastChild.append(
        mk('polygon', { points: P([[-cw, -cube], [0, ch - cube], [0, ch], [-cw, 0]]), fill: C.bLeft, stroke: C.bLine, 'stroke-linejoin': 'round' }),
        mk('polygon', { points: P([[cw, -cube], [0, ch - cube], [0, ch], [cw, 0]]), fill: C.bRight, stroke: C.bLine, 'stroke-linejoin': 'round' }),
        mk('polygon', { points: P([[0, -ch - cube], [cw, -cube], [0, ch - cube], [-cw, -cube]]), fill: C.bTop, stroke: C.bLine, 'stroke-linejoin': 'round' }),
      );
      g.appendChild(el);
      return el;
    }

    function build() {
      // work in CSS px of the hero (rects are scaled by page zoom on wide screens)
      const hr = hero.getBoundingClientRect(), cr = copy.getBoundingClientRect();
      const k = hr.width / hero.offsetWidth || 1;
      const W = hero.offsetWidth, H = hero.offsetHeight, small = W < 700;
      const s = small ? 0.72 : 1, A = 40 * s, B = 23 * s;
      geo = { w: 36 * s, h: 20.7 * s, T: 5 * s, cube: 40 * s };
      const ex = { l: (cr.left - hr.left) / k - 64 * s, r: (cr.right - hr.left) / k + 64 * s, t: (cr.top - hr.top) / k - 70 * s, b: (cr.bottom - hr.top) / k + 40 * s };
      const X0 = Math.round(W / 2), Y0 = Math.round(H / 2);
      if (bg) { bg.style.backgroundSize = 80 * s + 'px ' + 46 * s + 'px'; bg.style.backgroundPosition = (X0 - A) + 'px ' + (Y0 - B) + 'px'; }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.replaceChildren();
      let seed = 7 * 9301 + 49297;
      const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      const list = [], n = Math.ceil((W + H) / A) + 2;
      for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) {
        const x = X0 + (c - r) * A, y = Y0 + (c + r) * B;
        if (x < -A || x > W + A || y < 56 * s || y > H + B) continue;
        if (x > ex.l && x < ex.r && y > ex.t && y < ex.b) continue;
        const edge = Math.min(1, Math.max(Math.abs(x - X0) / (W / 2), Math.abs(y - Y0) / (H / 2)));
        if (rnd() < (small ? 0.34 : 0.25) * (0.45 + edge)) list.push({ key: r + ',' + c, x, y, r, c });
      }
      list.sort((a, b) => a.y - b.y || a.x - b.x);
      if (!placed) {
        // a few blocks to start with, never on neighbouring tiles
        placed = new Set(); const picked = [];
        list.forEach((t, i) => { if (i % 8 === 3 && !picked.some((q) => Math.hypot(q.x - t.x, q.y - t.y) < A * 3.2)) { placed.add(t.key); picked.push(t); } });
      }
      const { w, h, T } = geo, maxD = Math.hypot(W / 2, H / 2);
      tiles = list.map((t) => {
        const g = mk('g', { class: 't', transform: `translate(${t.x} ${t.y})` });
        const lift = mk('g', {});
        lift.append(
          mk('polygon', { points: P([[-w, 0], [0, h], [0, h + T], [-w, T]]), fill: C.left, stroke: C.line, 'stroke-linejoin': 'round' }),
          mk('polygon', { points: P([[w, 0], [0, h], [0, h + T], [w, T]]), fill: C.right, stroke: C.line, 'stroke-linejoin': 'round' }),
          mk('polygon', { class: 'top', points: P([[0, -h], [w, 0], [0, h], [-w, 0]]), fill: C.top, stroke: C.line, 'stroke-linejoin': 'round' }),
        );
        g.appendChild(lift);
        svg.appendChild(g);
        const d = Math.hypot(t.x - X0, t.y - Y0) / maxD;
        const tile = { ...t, g, lift, y0: 0, v: 0, target: 0, hot: false, cube: null, phase: (t.r + t.c) * 0.55 + t.x * 0.004, appear: 120 + d * 650 };
        if (placed.has(t.key)) tile.cube = { el: cubeEl(lift), y: reduce ? 0 : -70, v: 0, delay: tile.appear + 250, leaving: false };
        g._tile = tile;
        return tile;
      });
      t0 = performance.now();
      kick();
    }

    const setHot = (tile, on) => {
      if (!tile || tile.hot === on) return;
      tile.hot = on; tile.target = on ? -9 : 0;
      tile.g.classList.toggle('is-hot', on);
      kick();
    };
    let hotTile = null;
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const g = e.target.closest && e.target.closest('.t');
      const tile = g ? g._tile : null;
      if (tile !== hotTile) { setHot(hotTile, false); setHot(tile, true); hotTile = tile; }
    });
    svg.addEventListener('pointerleave', () => { setHot(hotTile, false); hotTile = null; });
    svg.addEventListener('click', (e) => {
      const g = e.target.closest && e.target.closest('.t');
      if (!g) return;
      const tile = g._tile;
      if (tile.cube && !tile.cube.leaving) {
        tile.cube.leaving = true; tile.cube.v = -2.2; placed.delete(tile.key);
        tile.v += 1.5; // the tile springs up as the block lifts off
      } else if (!tile.cube) {
        tile.cube = { el: cubeEl(tile.lift), y: reduce ? 0 : -150, v: 0, delay: 0, leaving: false };
        placed.add(tile.key);
      }
      if (e.pointerType === 'touch' || e.detail === 0) { setHot(tile, true); setTimeout(() => setHot(tile, false), 380); }
      kick();
    });

    function frame(now) {
      raf = 0;
      if (!visible) return;
      const dt = Math.min(48, now - last) / 16.67; last = now;
      const t = now - t0;
      let busy = !reduce; // the idle bob keeps the loop alive
      for (const tile of tiles) {
        // spring towards the hover target
        const f = (tile.target - tile.y0) * 0.16 - tile.v * 0.32;
        tile.v += f * dt; tile.y0 += tile.v * dt;
        if (Math.abs(tile.target - tile.y0) < 0.05 && Math.abs(tile.v) < 0.05) { tile.y0 = tile.target; tile.v = 0; } else busy = true;
        const bob = reduce ? 0 : Math.sin(t / 900 + tile.phase) * 1.6;
        // entrance: rise and fade in, staggered outward from the centre
        const a = reduce ? 1 : Math.min(1, Math.max(0, (t - tile.appear) / 600));
        const ease = 1 - Math.pow(1 - a, 3);
        if (a < 1) busy = true;
        tile.lift.setAttribute('transform', `translate(0 ${(tile.y0 + bob + (1 - ease) * 18).toFixed(2)})`);
        tile.g.style.opacity = a < 1 ? ease.toFixed(3) : '';
        const cb = tile.cube;
        if (cb) {
          const sh = cb.el.firstChild, body = cb.el.lastChild;
          if (cb.leaving) {
            cb.v -= 0.25 * dt; cb.y += cb.v * dt;
            const o = Math.max(0, 1 + cb.y / 50);
            body.setAttribute('transform', `translate(0 ${cb.y.toFixed(2)})`); body.style.opacity = o.toFixed(3); sh.setAttribute('opacity', (0.12 * o).toFixed(3));
            if (o <= 0) { cb.el.remove(); tile.cube = null; } else busy = true;
          } else if (t >= cb.delay || cb.delay === 0) {
            if (cb.y < 0 || Math.abs(cb.v) > 0.01) {
              cb.v += 0.9 * dt; cb.y += cb.v * dt;
              if (cb.y >= 0) {
                cb.y = 0;
                if (cb.v > 2) { tile.v += cb.v * 0.22; cb.v = -cb.v * 0.28; } else cb.v = 0; // bounce and nudge the tile down
              }
              busy = true;
            }
            const fall = Math.min(1, Math.max(0, 1 + cb.y / 150));
            body.setAttribute('transform', `translate(0 ${cb.y.toFixed(2)})`); body.style.opacity = '';
            sh.setAttribute('opacity', (0.12 * fall).toFixed(3));
            sh.setAttribute('transform', `scale(${(0.55 + 0.45 * fall).toFixed(3)})`);
          } else {
            body.style.opacity = '0'; busy = true;
          }
        }
      }
      if (busy) kick();
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; if (visible) { last = performance.now(); kick(); } }).observe(hero);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) { last = performance.now(); kick(); } });

    let rt = 0, lastW = 0;
    const rebuild = () => { if (hero.offsetWidth === lastW) return; lastW = hero.offsetWidth; build(); };
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(rebuild, 120); });
    const copyH = () => copy.offsetHeight;
    let builtH = 0;
    if (document.fonts) document.fonts.ready.then(() => { if (Math.abs(copyH() - builtH) > 2) { lastW = 0; rebuild(); builtH = copyH(); } });
    rebuild(); builtH = copyH();
  })();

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
  // the heading and the grid pin together
  const fitBox = document.createElement('div');
  fitBox.className = 'fit__pin';
  const fitHead = fit.querySelector('.fit__head'), fitGrid = fit.querySelector('.fitbox--fit__grid');
  fitHead.parentNode.insertBefore(fitBox, fitHead); fitBox.append(fitHead, fitGrid);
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
