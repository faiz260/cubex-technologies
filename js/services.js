(() => {
  document.documentElement.classList.add('js');
  if (window.cubexZoom) addEventListener('resize', window.cubexZoom);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- isometric blocks, same drawing as the Home service icons ---------- */
  const U = 26, V = 15, H = 30;
  const at = (x, y, z) => [(x - y) * U, (x + y) * V - z * H];
  const poly = (c, pts) => `<polygon class="${c}" points="${pts.map((p) => p.map((n) => +n.toFixed(2)).join()).join(' ')}"/>`;
  const box = (x, y, z, w, d, h) =>
    poly('l', [at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z)]) +
    poly('r', [at(x + w, y + d, z + h), at(x + w, y, z + h), at(x + w, y, z), at(x + w, y + d, z)]) +
    poly('t', [at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)]);
  // cubes: [x, y, z, hot]
  const blocks = (list) => list.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2])
    .map(([x, y, z, hot], i) => `<g class="cb${hot ? ' hot' : ''}" style="--i:${i}">${box(x, y, z, 1, 1, 1)}</g>`).join('');

  /* ---------- hero: pinned, one problem per scroll step ---------- */
  const S = [
    { q: 'Orders get retyped from WhatsApp', n: 'WhatsApp systems', id: 'whatsapp', c: [[1, 0, 0], [1, 1, 0], [1, 2, 0, 1]] },
    { q: 'We copy the same details all day', n: 'AI automation', id: 'automation', c: [[0, 1, 0], [1, 1, 0, 1], [2, 1, 0]] },
    { q: 'Small decisions wait for one person', n: 'AI agents', id: 'agents', c: [[1, 1, 0], [1, 1, 1], [1, 1, 2, 1]] },
    { q: 'Everything lives in a spreadsheet', n: 'Custom software', id: 'custom', c: [[1, 1, 0, 1]] },
    { q: 'Departments never agree on numbers', n: 'ERP systems', id: 'erp', c: [[0.5, 0.5, 0], [1.5, 0.5, 0], [0.5, 1.5, 0], [1.5, 1.5, 0, 1]] },
    { q: 'We forget to follow up leads', n: 'CRM systems', id: 'crm', c: [[0, 1, 0], [0, 1, 1], [0, 1, 2, 1], [1, 1, 0], [1, 1, 1], [2, 1, 0]] },
    { q: 'Customers keep asking for an app', n: 'Web and mobile apps', id: 'apps', c: [[1.5, 0.5, 0], [1.5, 0.5, 1, 1], [0.5, 1.5, 0], [1.5, 1.5, 0]] },
  ];
  const arrow = '<img src="assets/arrow-right.svg?v=3" alt="" width="16" height="16">';
  const hero = $('#finder'), pin = $('#heroPin'), picker = $('#picker'), nav = $('.nav');
  picker.innerHTML = S.map((s, i) => `<div class="pick-w"><button type="button" class="pick" aria-pressed="false"><svg viewBox="-84 -84 168 188" aria-hidden="true"><g class="all"><g class="base">${box(0, 0, -0.2, 3, 3, 0.2)}</g>${blocks(s.c)}</g></svg><span>${s.q}</span></button><a class="fixes" href="#${s.id}">${s.n} ${arrow}</a></div>`).join('');
  const picks = $$('.pick-w');
  let cur = -1, pinned = false, start = 0, span = 0;
  function choose(i) {
    if (i === cur) return;
    cur = i;
    picks.forEach((w, k) => { w.classList.toggle('is-on', k === i); w.classList.remove('play'); w.firstChild.setAttribute('aria-pressed', k === i); });
    void picks[i].offsetWidth; picks[i].classList.add('play');
    if (picker.scrollWidth > picker.clientWidth) picker.scrollTo({ left: picks[i].offsetLeft - (picker.clientWidth - picks[i].offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }
  const onScroll = () => { if (pinned) choose(Math.min(6, Math.max(0, Math.floor((scrollY - start) / span * 7)))); };
  function layoutPin() {
    const Z = parseFloat(document.documentElement.style.zoom) || 1, top = nav.offsetHeight, h = innerHeight / Z - top;
    // short laptop windows: scale the hero down a little so it still fits while pinned
    const f = $('#heroFit'); f.style.zoom = ''; const need = f.offsetHeight, k = Math.min(1, h / need);
    f.style.zoom = k < 1 && k >= 0.7 ? k : '';
    pinned = k >= 0.7; // too short a window: leave it unpinned, the blocks are still clickable
    hero.classList.toggle('is-pinned', pinned);
    if (!pinned) { if (cur < 0) choose(0); return; }
    span = Math.max(240, innerHeight * 0.4) * 7; // screen px
    start = 0; // the hero is the first thing on the page
    hero.style.setProperty('--pin-top', top + 'px'); hero.style.setProperty('--pin-h', h + 'px'); hero.style.setProperty('--pin-span', span / Z + 'px');
    onScroll();
  }
  picks.forEach((w, i) => w.firstChild.addEventListener('click', () => {
    if (pinned) scrollTo({ top: start + span * (i + 0.5) / 7, behavior: reduce ? 'auto' : 'smooth' }); else choose(i);
  }));
  addEventListener('scroll', onScroll, { passive: true });
  let lw = 0; // phones resize the window when the address bar hides; only a width change re-measures there
  addEventListener('resize', () => { if (innerWidth === lw && innerWidth < 1000) return; lw = innerWidth; layoutPin(); });
  layoutPin(); if (document.fonts) document.fonts.ready.then(layoutPin);

  /* ---------- services 1: line icons with one part filled ---------- */
  const pg = (c, pts) => poly(c, pts.map((p) => at(...p)));
  const front = (c, x, w, z, h, y) => pg(c, [[x, y, z + h], [x + w, y, z + h], [x + w, y, z], [x, y, z]]); // a rectangle on the left-facing side
  const ln = (...p) => `<path d="M${p.map((q) => at(...q).map((n) => n.toFixed(1)).join(' ')).join('L')}"/>`;
  const svg = (vb, s) => `<svg viewBox="${vb}"><defs><linearGradient id="blueL" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2f74f2"/><stop offset="1" stop-color="#0044c2"/></linearGradient></defs>${s}</svg>`;
  const eight = () => { let o = ''; for (const z of [0, 1]) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) o += x && y && z ? `<g class="f up">${box(x, y, z, 1, 1, 1)}</g>` : box(x, y, z, 1, 1, 1); return o; };
  const ICONS = {
    custom: () => svg('-54 -62 124 124', eight()),
    erp: () => svg('-68 -72 140 140', `<g class="dn">${box(0, 0, -0.2, 2.4, 2.4, 0.45)}</g><g class="f">${box(0, 0, 0.75, 2.4, 2.4, 0.45)}</g><g class="up">${box(0, 0, 1.7, 2.4, 2.4, 0.45)}${ln([1.2, 0, 2.15], [1.2, 2.4, 2.15])}${ln([0, 1.2, 2.15], [2.4, 1.2, 2.15])}</g>`),
    apps: () => svg('-9 -72 144 144', `${box(0, 0, 0, 3, 0.3, 2.3)}${ln([0, 0.3, 1.9], [3, 0.3, 1.9])}${front('l', 0.25, 0.8, 0.95, 0.65, 0.3)}${ln([1.35, 0.3, 1.45], [2.6, 0.3, 1.45])}${ln([1.35, 0.3, 1.1], [2.2, 0.3, 1.1])}<g class="dn">${box(1.5, 1.2, -0.3, 1.15, 0.22, 2)}${front('f l', 1.62, 0.91, 0.45, 1.05, 1.42)}${ln([1.62, 1.42, 0.2], [2.53, 1.42, 0.2])}</g>`),
  };
  $$('[data-icon]').forEach((e) => { e.innerHTML = ICONS[e.dataset.icon](); });

  /* ---------- services 2: boxy pattern behind each visual ---------- */
  const boxy = $$('.boxy');
  function drawBoxy() {
    boxy.forEach((el, n) => {
      const W = el.clientWidth, H = el.clientHeight, a = 34, b = 19.6; let s = 31 + n * 977, o = '';
      const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let r = 0; r * b < H + 120; r++) for (let c = -1; c * a * 2 < W + a * 2; c++) {
        const x = c * a * 2 + (r % 2 ? a : 0), y = r * b, k = rnd(), k2 = rnd();
        // more blocks towards two opposite corners, a different pair on each visual
        const u = x / W, v = y / H, d = n % 2 ? Math.abs(u - v) : Math.abs(u + v - 1), up = k < 0.02 + d * d * 0.8, q = (h) => [[x, y - b - h], [x + a, y - h], [x, y + b - h], [x - a, y - h]];
        if (!up) { o += poly('flat', q(0)); continue; }
        const h = 14 + Math.round(k2 * 3) * 17;
        o += `<g class="${k2 > 0.55 ? 'bb' : ''}" style="--t:${(2.6 + k2 * 2).toFixed(1)}s;--o:-${(k * 9).toFixed(1)}s">${poly('l', [[x - a, y - h], [x, y + b - h], [x, y + b + 14], [x - a, y + 14]])}${poly('r', [[x + a, y - h], [x, y + b - h], [x, y + b + 14], [x + a, y + 14]])}${poly('t', q(h))}</g>`;
      }
      el.innerHTML = o;
    });
  }
  drawBoxy();
  let bw = innerWidth; addEventListener('resize', () => { if (innerWidth !== bw) { bw = innerWidth; drawBoxy(); } });
  $$('.run li,.wa p').forEach((e) => e.style.setProperty('--n', [...e.parentNode.children].indexOf(e)));

  /* ---------- AI agent: approve ---------- */
  const okB = $('#agentOk');
  okB.addEventListener('click', () => {
    const on = okB.getAttribute('aria-pressed') !== 'true'; okB.setAttribute('aria-pressed', on);
    okB.textContent = on ? '✓ Approved' : 'Approve'; $('#agentMsg').textContent = on ? 'Refund sent, customer told' : 'Over your AED 300 limit';
  });

  /* ---------- links to a dark card also show its description ---------- */
  const dks = $$('.dk');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), t = a && a.getAttribute('href').length > 1 && $(a.getAttribute('href')), d = t && t.closest('.dk');
    dks.forEach((x) => x.classList.toggle('is-shown', x === d));
    if (d) { e.preventDefault(); d.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }
  });

  /* ---------- scroll reveal + entry animations ---------- */
  $('#bars').innerHTML = [['WhatsApp bot', 7500], ['AI automation, one task', 7500], ['Custom software', 15000], ['Custom CRM', 15000], ['AI agent', 18000], ['Web app or first version', 25000], ['ERP system', 45000]]
    .map(([n, v], i) => {
      const h = (v / 45000) * 250, w = 55, d = 31, P = (c, a) => poly(c, a);
      return `<li class="bar" style="--n:${i};--w:${(v / 450).toFixed(1)}%"><b>${v.toLocaleString('en-US')}</b><svg viewBox="-56 -1 112 ${h + d * 2 + 2}" aria-hidden="true">${P('l', [[-w, d], [0, d * 2], [0, d * 2 + h], [-w, d + h]])}${P('r', [[w, d], [0, d * 2], [0, d * 2 + h], [w, d + h]])}${P('t', [[0, 0], [w, d], [0, d * 2], [-w, d]])}</svg><i></i><span>${n}</span></li>`;
    }).join('');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('[data-reveal]').forEach((e) => io.observe(e));
  const go = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('go'); go.unobserve(e.target); } }), { threshold: 0.35 });
  $$('[data-go]').forEach((e) => go.observe(e));

  /* ---------- buy or build ---------- */
  const B = [
    ['Buy a ready-made package.', 'Thousands of companies do this the same way, so a package usually costs less. We’ll tell you that on the first call.', 'No project needed', []],
    ['Use one we already built.', 'Qasid gives your team a shared WhatsApp inbox. tourOS runs HR, attendance and payroll for travel agencies.', 'Qasid: AED 3,700 setup, then AED 185 per team a month', [8]],
    ['Keep your software. Fix the gaps.', 'Automation moves details between the systems you already have, so nobody types them twice.', 'One office task from AED 7,500 + VAT', [8, 7, 5, 4]],
    ['Build it around you.', 'Your process is the reason customers choose you. Software should follow it, not the other way round.', 'Custom software from AED 15,000 + VAT', [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ];
  const cells = []; for (let i = 0; i < 9; i++) cells.push([(i / 3 | 0) * 1.12, (i % 3) * 1.12]);
  // drawn at double size; cells run back to front
  $('#bobArt').innerHTML = `<g transform="scale(2)">` + cells.map(([x, y], i) => ({ x, y, i })).sort((a, b) => a.x + a.y - b.x - b.y).map((c) => `<g class="cb" data-i="${c.i}">${box(c.x, c.y, 0, 1, 1, 0.8)}</g>`).join('') + '</g>';
  const range = $('#bobRange'), bv = $('#bobV');
  const setBob = () => {
    const i = +range.value, b = B[i];
    range.style.setProperty('--p', (i / 3) * 100 + '%'); range.setAttribute('aria-valuetext', b[0]);
    $('h3', bv).textContent = b[0]; $('p', bv).textContent = b[1]; $('.price', bv).textContent = b[2];
    $$('#bobArt .cb').forEach((g) => g.classList.toggle('hot', b[3].includes(+g.dataset.i)));
  };
  range.addEventListener('input', setBob); setBob();

  /* ---------- FAQ ---------- */
  $$('.qa__q').forEach((b) => b.addEventListener('click', () => {
    const qa = b.parentElement, open = !qa.classList.contains('is-open');
    $$('.qa').forEach((x) => { x.classList.remove('is-open'); x.firstElementChild.setAttribute('aria-expanded', 'false'); });
    if (open) { qa.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
  }));

  /* ---------- footer blocks: scale to narrow screens ---------- */
  const strip = $('.footer__strip'), fit = () => { strip.style.zoom = ''; const w = strip.parentElement.clientWidth - parseFloat(getComputedStyle(strip.parentElement).paddingLeft) * 2; strip.style.zoom = w < 700 ? w / 720 : ''; };
  fit(); addEventListener('resize', fit);
})();
