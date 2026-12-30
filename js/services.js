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

  /* ---------- hero: problem picker ---------- */
  const S = [
    { q: 'Orders get retyped from WhatsApp', n: 'WhatsApp systems', p: 'AED 7,500', id: 'whatsapp', t: 'A bot replies, collects the details and saves the order, on the number you already use.', c: [[1, 0, 0], [1, 1, 0], [1, 2, 0, 1]] },
    { q: 'We copy the same details all day', n: 'AI automation', p: 'AED 7,500', id: 'automation', t: 'It reads the email or bill, fills in your system and asks when something looks wrong.', c: [[0, 1, 0], [1, 1, 0, 1], [2, 1, 0]] },
    { q: 'Small decisions wait for one person', n: 'AI agents', p: 'AED 18,000', id: 'agents', t: 'An agent checks, acts and confirms. Anything over your limits still waits for you.', c: [[1, 1, 0], [1, 1, 1], [1, 1, 2, 1]] },
    { q: 'Everything lives in a spreadsheet', n: 'Custom software', p: 'AED 15,000', id: 'custom', t: 'One tool for approvals, orders or records, built around how you already work.', c: [[1, 1, 0, 1]] },
    { q: 'Departments never agree on numbers', n: 'ERP systems', p: 'AED 45,000', id: 'erp', t: 'Sales, stock, staff and accounts share one set of records.', c: [[0.5, 0.5, 0], [1.5, 0.5, 0], [0.5, 1.5, 0], [1.5, 1.5, 0, 1]] },
    { q: 'We forget to follow up leads', n: 'CRM systems', p: 'AED 15,000', id: 'crm', t: 'Every lead has an owner, a stage and a next step that match how you sell.', c: [[0, 1, 0], [0, 1, 1], [0, 1, 2, 1], [1, 1, 0], [1, 1, 1], [2, 1, 0]] },
    { q: 'Customers keep asking for an app', n: 'Web and mobile apps', p: 'AED 25,000', id: 'apps', t: 'Portals, bookings, staff apps, or software you sell to other companies.', c: [[1.5, 0.5, 0], [1.5, 0.5, 1, 1], [0.5, 1.5, 0], [1.5, 1.5, 0]] },
  ];
  const picker = $('#picker'), ans = $('#answer');
  picker.innerHTML = S.map((s, i) => `<button class="pick" role="tab" aria-selected="false" data-i="${i}"><svg viewBox="-84 -84 168 188" aria-hidden="true"><g class="all"><g class="base">${box(0, 0, -0.2, 3, 3, 0.2)}</g>${blocks(s.c)}</g></svg><span>${s.q}</span></button>`).join('');
  const picks = $$('.pick');
  let ansT = 0;
  function choose(i, first) {
    picks.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; b.classList.remove('play'); });
    void picks[i].offsetWidth; picks[i].classList.add('play');
    const s = S[i], set = () => { $('#ansName').textContent = s.n; $('#ansText').textContent = s.t; $('#ansPrice').textContent = s.p; $('#ansLink').href = '#' + s.id; ans.classList.remove('is-swap'); };
    clearTimeout(ansT);
    if (first || reduce) set(); else { ans.classList.add('is-swap'); ansT = setTimeout(set, 180); }
  }
  picks.forEach((b, i) => b.addEventListener('click', () => {
    choose(i);
    if (picker.scrollWidth > picker.clientWidth) picker.scrollTo({ left: b.offsetLeft - (picker.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }));
  const arrows = (items, go) => items.forEach((b, i) => b.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return; e.preventDefault(); const k = (i + d + items.length) % items.length; go(k); items[k].focus();
  }));
  arrows(picks, choose);
  choose(0, true);

  /* ---------- scroll reveal + entry animations ---------- */
  $$('.doc mark,.rec__l b,.rec__f').forEach((e) => { const l = e.closest('p'); e.style.setProperty('--n', [...l.parentNode.children].indexOf(l) - 1); });
  $$('.agent__s').forEach((e, i) => e.style.setProperty('--n', i));
  $('#bars').innerHTML = [['WhatsApp bot', 7500], ['AI automation, one task', 7500], ['Custom software', 15000], ['Custom CRM', 15000], ['AI agent', 18000], ['Web app or first version', 25000], ['ERP system', 45000]]
    .map(([n, v], i) => {
      const h = (v / 45000) * 250, w = 55, d = 31, P = (c, a) => poly(c, a);
      return `<li class="bar" style="--n:${i};--w:${(v / 450).toFixed(1)}%"><b>${v.toLocaleString('en-US')}</b><svg viewBox="-56 -1 112 ${h + d * 2 + 2}" aria-hidden="true">${P('l', [[-w, d], [0, d * 2], [0, d * 2 + h], [-w, d + h]])}${P('r', [[w, d], [0, d * 2], [0, d * 2 + h], [w, d + h]])}${P('t', [[0, 0], [w, d], [0, d * 2], [-w, d]])}</svg><i></i><span>${n}</span></li>`;
    }).join('');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('[data-reveal]').forEach((e) => io.observe(e));
  const go = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('go'); go.unobserve(e.target); } }), { threshold: 0.35 });
  $$('[data-go]').forEach((e) => go.observe(e));
  $('[data-replay]').addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); a.classList.remove('go'); void a.offsetWidth; a.classList.add('go'); });

  /* ---------- AI agent: approve ---------- */
  const agent = $('#agent'), okB = $('#agentOk');
  okB.addEventListener('click', () => {
    const done = agent.classList.toggle('is-done');
    $('#agentAsk').textContent = done ? 'You approved AED 320' : 'Over AED 300, so it needs your OK';
    $('.ask', agent).textContent = done ? '✓' : '!';
    okB.textContent = done ? 'Start again' : 'Approve AED 320';
  });

  /* ---------- WhatsApp options ---------- */
  const wa = $$('#waTabs button'), setWa = (i) => { $('#waArt').dataset.wa = i; wa.forEach((b, k) => b.setAttribute('aria-selected', k === i)); };
  wa.forEach((b, i) => b.addEventListener('click', () => setWa(i))); arrows(wa, setWa);

  /* ---------- ERP: one sale updates every department ---------- */
  const E = { eSales: 41, eStock: 120, eAcc: 86400, eStaff: 3 }, erp = $('#erpArt');
  const count = (el, from, to) => {
    if (reduce) { el.textContent = to.toLocaleString('en-US'); return; }
    const t0 = performance.now(), f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 700)); el.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  let sellT = 0;
  $('#erpSell').addEventListener('click', () => {
    clearTimeout(sellT);
    const add = E.eStock >= 10 ? { eSales: 1, eStock: -10, eAcc: 4500, eStaff: 1 } : { eSales: 0, eStock: 120, eAcc: 0, eStaff: 0 };
    for (const k in add) { count($('#' + k), E[k], E[k] + add[k]); E[k] += add[k]; }
    $('#erpMsg').textContent = add.eSales ? 'One entry. Four departments up to date.' : 'Out of chairs, so stock was reordered.';
    erp.classList.remove('is-sold'); void erp.offsetWidth; erp.classList.add('is-sold');
    sellT = setTimeout(() => erp.classList.remove('is-sold'), 1500);
  });

  /* ---------- custom software: today / your tool ---------- */
  $$('[data-cv]').forEach((b) => b.addEventListener('click', () => { $('#customArt').dataset.v = b.dataset.cv; $$('[data-cv]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));

  /* ---------- CRM: move a lead ---------- */
  const board = $('#crm-board'), stages = ['new lead', 'quoted', 'won'];
  const leads = [['Lina K.', 'Call today', 0], ['Omar T.', 'Send quote', 0], ['Reem A.', 'Chase Friday', 1], ['Sami D.', 'Start work', 2]].map(([n, t, c]) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'lead-c';
    el.innerHTML = `<b>${n}</b><span>${t}</span>`; board.append(el);
    return { el, n, c, t: performance.now() };
  });
  const next = ['Call today', 'Chase Friday', 'Start work'];
  function lay() {
    const cols = $$('.col', board);
    [0, 1, 2].forEach((c) => leads.filter((l) => l.c === c).sort((a, b) => a.t - b.t).forEach((l, i, all) => {
      const gap = Math.min(64, (board.offsetHeight - 40 - 64) / Math.max(1, all.length - 1));
      l.el.style.width = cols[c].offsetWidth - 16 + 'px';
      l.el.style.transform = `translate(${cols[c].offsetLeft + 8}px,${40 + i * gap}px)`; l.el.style.zIndex = i + 1; l.el.dataset.c = c;
    }));
  }
  leads.forEach((l, i) => { l.t = i; l.el.addEventListener('click', () => {
    l.c = (l.c + 1) % 3; l.t = performance.now(); $('span', l.el).textContent = next[l.c];
    $('#crmHint').textContent = `${l.n} moved to ${stages[l.c]}. Next step: ${next[l.c][0].toLowerCase() + next[l.c].slice(1)}.`; lay();
  }); });
  lay(); new ResizeObserver(lay).observe(board);

  /* ---------- apps ---------- */
  const tabs = $$('#appTabs .ptab'), scenes = $$('.scene');
  const setApp = (i) => { tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', k === i); }); scenes.forEach((s, k) => s.classList.toggle('is-on', k === i)); };
  tabs.forEach((t, i) => t.addEventListener('click', () => setApp(i))); arrows(tabs, setApp);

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
