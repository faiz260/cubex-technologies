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

  /* ---------- services: seven panels, one open ---------- */
  const conveyor = () => {
    const step = 2.5, c = (x) => box(x, 0, 0, 1, 1, 1), sweep = [at(2, 1, 0), at(2, 1, 1), at(2, 0, 1), at(14, 0, 1), at(14, 0, 0), at(14, 1, 0)].map((p) => p.join()).join(' ');
    const row = (from, n) => Array.from({ length: n }, (_, i) => c(from + i * step)).join('');
    return `<svg class="belt" viewBox="-190 -112 426 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="bc"><polygon points="${sweep}"/></clipPath></defs>
      <polygon class="track" points="${[at(-14, -0.25, 0), at(14, -0.25, 0), at(14, 1.25, 0), at(-14, 1.25, 0)].map((p) => p.join()).join(' ')}"/>
      <g class="mv">${row(-14, 6)}</g>${box(-0.2, -0.6, 0, 2.2, 2.2, 2.2)}
      <polygon points="${[at(2, 1, 0), at(2, 1, 1), at(2, 0, 1), at(2, 0, 0)].map((p) => p.join()).join(' ')}" fill="#0b0b0d"/>
      <g clip-path="url(#bc)"><g class="mv out">${row(1 - step, 7)}</g></g></svg>`;
  };
  const bits = () => {
    let s = 11; const r = (m) => ((s = (s * 9301 + 49297) % 233280) / 233280 - 0.5) * m;
    return `<div class="bits" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i class="${i === 15 ? 'b' : ''}" style="--x:${r(190).toFixed()}px;--y:${r(150).toFixed()}px;--a:${r(120).toFixed()}deg;--d:${i * 18}ms"></i>`).join('')}</div>`;
  };
  const venn = () => `<svg class="venn" viewBox="0 0 440 300" role="img" aria-label="Sales, stock, staff and accounts overlapping around one shared record">${[['Sales', 170, 105, -70, -50, 118, 80, 'middle'], ['Stock', 270, 105, 70, -50, 322, 80, 'middle'], ['Staff', 170, 195, -70, 50, 118, 230, 'middle'], ['Accounts', 270, 195, 70, 50, 322, 230, 'middle']]
    .map(([n, x, y, dx, dy, tx, ty, a]) => `<g class="c" style="--x:${dx}px;--y:${dy}px"><circle cx="${x}" cy="${y}" r="100"/><text x="${tx}" y="${ty}" text-anchor="${a}">${n}</text></g>`).join('')}<g transform="translate(220 137)"><g class="m hot2">${box(0, 0, 0, 1, 1, 1)}</g></g></svg>`;
  const line = 'M70 210C190 210 190 130 332 130S470 60 594 60';
  const P = [
    { id: 'automation', k: 'dark', n: 'AI automation', t: 'It does the copying, checking and filing. You hear about it when something looks wrong.', p: 'One office task from AED 7,500 + VAT', u: 'ai-automation', a: conveyor() },
    { id: 'agents', k: 'ice', n: 'AI agents', t: 'They do the legwork on a task, then wait for your yes on anything that matters.', p: 'From AED 18,000 + VAT', u: 'ai-agent-development', a: '<button type="button" class="ok-t" aria-pressed="false"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i><span>Tap to approve</span></button>' },
    { id: 'whatsapp', k: 'blue', n: 'WhatsApp systems', t: 'A chatbot, a shared team inbox, or a bot that saves messages as records.', p: 'Bots from AED 7,500 + VAT', u: 'whatsapp-automation', a: '<div class="say"><p>Do you have 20 chairs?</p><p>Yes. Where should we deliver them?</p></div>' },
    { id: 'custom', k: 'grey', n: 'Custom software', t: 'Loose spreadsheets become one tool that fits how you already work.', p: 'From AED 15,000 + VAT', u: 'custom-software-development', a: bits() },
    { id: 'erp', k: 'dark', n: 'ERP systems', t: 'Sales, stock, staff and accounts finally look at the same numbers.', p: 'From AED 45,000 + VAT', u: 'erp-development', a: venn() },
    { id: 'crm', k: 'ice', n: 'CRM systems', t: 'Every lead has a next step, so nobody gets forgotten on the way to a sale.', p: 'From AED 15,000 + VAT', u: 'crm-development', a: `<svg class="path" viewBox="0 0 664 280" role="img" aria-label="A lead moving from first message to quote to sale"><path d="${line}"/><path class="go-l" pathLength="1" d="${line}"/><circle class="st" cx="70" cy="210" r="9"/><circle class="st" cx="332" cy="130" r="9"/><circle class="st" cx="594" cy="60" r="9"/><circle class="dot" r="17"/><text x="70" y="256" text-anchor="middle">Lead</text><text x="332" y="176" text-anchor="middle">Quote</text><text x="594" y="106" text-anchor="middle">Won</text></svg>` },
    { id: 'apps', k: 'blue', n: 'Web and mobile apps', t: 'Portals, bookings and staff apps, or software you sell to other companies.', p: 'First version from AED 25,000 + VAT', u: 'web-mobile-app-development', a: '<div class="ph"><span>Thursday</span><b>11:00</b><em>Booked</em></div>' },
  ];
  const panels = $('#panels');
  panels.innerHTML = P.map((p) => `<article class="pn pn--${p.k}" id="${p.id}"><button type="button" class="pn__tab" aria-expanded="false" aria-controls="${p.id}-in"><span>${p.n}</span></button><div class="pn__in" id="${p.id}-in"><div class="pn__art">${p.a}</div><div class="pn__copy"><h3>${p.n}</h3><p>${p.t}</p><div class="pn__foot"><b class="price">${p.p}</b><a class="more" href="https://www.cubextechnologies.ae/services/${p.u}">Learn more ${arrow}</a></div></div></div></article>`).join('');
  const pns = $$('.pn', panels);
  const open = (el) => pns.forEach((p) => { p.classList.toggle('is-open', p === el); p.firstChild.setAttribute('aria-expanded', p === el); p.firstChild.tabIndex = p === el ? -1 : 0; });
  open(pns[0]);
  let hv = 0;
  pns.forEach((p) => {
    p.firstChild.addEventListener('click', () => open(p));
    p.addEventListener('pointerenter', (e) => { clearTimeout(hv); if (e.pointerType === 'mouse' && innerWidth > 1240) hv = setTimeout(() => open(p), 110); });
    p.addEventListener('pointerleave', () => clearTimeout(hv));
  });
  // links to one service open its panel
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'), p = a && pns.find((x) => '#' + x.id === a.getAttribute('href'));
    if (!p) return;
    e.preventDefault(); open(p);
    (innerWidth > 1240 ? panels : p).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: innerWidth > 1240 ? 'center' : 'start' });
  });
  const okT = $('.ok-t');
  okT.addEventListener('click', () => { const on = okT.getAttribute('aria-pressed') !== 'true'; okT.setAttribute('aria-pressed', on); $('span', okT).textContent = on ? 'Approved' : 'Tap to approve'; });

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
