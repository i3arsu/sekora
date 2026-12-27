
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { word: projects, orders, log, t } = JSON.parse($('#data').textContent);
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const works = new Set($$('.full').map((d) => d.id));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- zaglavlje poprima boju onoga što je ispod njega ---------- */
{
  const top = $('.top'), zones = $$('[data-bar]');
  let queued = false;
  const paintBar = () => {
    queued = false;
    document.documentElement.classList.toggle('scrolled', scrollY > ($('.h-word')?.offsetHeight ?? 0) * 0.9);
    const h = top.offsetHeight, w = document.documentElement.clientWidth, mid = w / 2;
    const boxes = zones.map((z) => [z.dataset.bar || (scrollY > 2 ? '#fff' : 'transparent'), z.getBoundingClientRect()]);
    const at = (x, y) => boxes.findLast(([, b]) => b.top <= y && b.bottom > y && b.left <= x && b.right > x)?.[0] ?? 'transparent';
    const row = (y) => [at(1, y), at(w - 2, y)];
    const a = row(0), b = row(h - 1);
    // granica dvaju polja koja upravo prolazi kroz zaglavlje
    const edge = a.join() === b.join() ? h : Math.min(h, ...boxes.map(([, x]) => x.top).filter((y) => y > 0 && y < h));
    const band = ([l, r]) => `linear-gradient(90deg, ${l} ${mid}px, ${r} ${mid}px)`;
    top.style.background = `${band(a)} 0 0 / 100% ${edge}px no-repeat, ${band(b)} 0 ${edge}px / 100% ${h - edge}px no-repeat`;
    top.dataset.t = {"#fff":"bijelo","#eaf1fb":"nebo","#2e6bc6":"krilo","#16233f":"kapa"}[(edge > h / 2 ? a : b)[0]] ?? $('.hero').dataset.t;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paintBar); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  paintBar();
}

// Promjena rasporeda iznad kliknutog elementa ne smije ga pomaknuti s mjesta.
const steady = (el, change) => {
  const y = el.getBoundingClientRect().top;
  change();
  scrollBy({ top: el.getBoundingClientRect().top - y, behavior: 'instant' });
};

/* ---------- rad preko cijelog ekrana ---------- */
let shown = null, origin = null;
const inset = (r) => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px)`;
const reveal = (d, back) => d.animate([{ clipPath: inset(origin.getBoundingClientRect()) }, { clipPath: 'inset(0px)' }], { duration: back ? 380 : 560, easing: 'cubic-bezier(.2, .8, .2, 1)', direction: back ? 'reverse' : 'normal' }).finished;

function openFull(id, from) {
  const d = document.getElementById(id);
  if (shown === d) return;
  if (shown) shut(true);
  shown = d;
  origin = from ?? null;
  d.showModal();
  d.scrollTop = 0;
  $('h2', d).focus({ preventScroll: true });
  $('.live', d)?.start();
  if (origin && !calm.matches) reveal(d);
}
function openWork(id, from) {
  history.pushState({ rad: id }, '', `#${id}`);
  openFull(id, from);
}
function shut(now) {
  const d = shown;
  if (!d) return;
  shown = null;
  // ako je rad u međuvremenu ponovno otvoren, ostaje otvoren
  const end = () => { if (shown === d) return; d.close(); $('.live', d)?.stop(); };
  if (!now && origin?.isConnected && !calm.matches) reveal(d, true).then(end, end);
  else end();
}
// natrag u pregledniku zatvara rad, a gumb i Esc rade isto što i natrag
const leave = () => { if (history.state?.rad) history.back(); else { history.replaceState(null, '', location.pathname); shut(); } };
addEventListener('popstate', () => { const id = location.hash.slice(1); if (works.has(id)) openFull(id); else shut(); });
for (const d of $$('.full')) {
  $('.shut', d).addEventListener('click', leave);
  d.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.hash.slice(1);
  if (works.has(id)) { e.preventDefault(); openWork(id, $('picture', a) ?? a); return; }
  if (a.dataset.need) $$('#form [name=type]')[a.dataset.need].checked = true;
  if (shown) {
    e.preventDefault();
    shut(true);
    history.replaceState(null, '', a.hash);
    document.getElementById(id).scrollIntoView({ behavior: 'instant' });
  }
});

/* ---------- scene prate skrolanje ---------- */
{
  const scenes = $$('.sc'), near = new Set();
  let queued = false;
  const run = () => {
    queued = false;
    for (const s of near) {
      const r = s.getBoundingClientRect();
      s.style.setProperty('--p', clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1).toFixed(4));
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  if (!calm.matches) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => near[e.isIntersecting ? 'add' : 'delete'](e.target)); ask(); });
    scenes.forEach((s) => io.observe(s));
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
  }
}

/* ---------- pokreni kad dođe na ekran ---------- */
const once = (el, fn, threshold = 0.45) => {
  if (!el) return;
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold });
  io.observe(el);
};

/* ---------- web: karusel ---------- */
{
  const rail = $('#rail'), slides = $$('.slide', rail), count = $('#carNow'), last = slides.length - 1;
  let at = 0, queued = false;
  // prva stranica stoji uz lijevi rub, zadnja uz desni, ostale u sredini
  const stops = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    return slides.map((s, i) => (i === 0 ? 0 : i === last ? max : clamp(s.offsetLeft + s.offsetWidth / 2 - rail.clientWidth / 2, 0, max)));
  };
  const read = () => {
    queued = false;
    const x = rail.scrollLeft, d = stops().map((v) => Math.abs(v - x)), i = d.indexOf(Math.min(...d));
    if (i === at) return;
    at = i;
    slides.forEach((s, n) => s.classList.toggle('on', n === i));
    count.textContent = i + 1;
    document.documentElement.style.setProperty('--web', slides[i].dataset.color);
  };
  const to = (i) => rail.scrollTo({ left: stops()[(i + slides.length) % slides.length], behavior: calm.matches ? 'instant' : 'smooth' });
  rail.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(read); } }, { passive: true });
  $('#prev').addEventListener('click', () => to(at - 1));
  $('#next').addEventListener('click', () => to(at + 1));
  // stranica koja samo viri s ruba na klik prvo dođe naprijed
  slides.forEach((s, i) => {
    $('a', s).addEventListener('click', (e) => { if (e.detail && i !== at) { e.preventDefault(); to(i); } });
    $('a', s).addEventListener('focus', () => { if ($('a', s).matches(':focus-visible')) to(i); });
  });
}

/* ---------- živi prikaz stranica ---------- */
for (const box of $$('.live')) {
  const btn = $('.live-on', box);
  let frame;
  const fit = () => {
    if (!frame) return;
    if (!box.clientWidth) return;
    const small = box.clientWidth < 620;
    const vw = small ? 390 : 1360, k = box.clientWidth / vw;
    Object.assign(frame.style, { width: `${vw}px`, height: `${Math.ceil(box.clientHeight / k)}px`, transform: `scale(${k})` });
  };
  const load = () => {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.src = box.dataset.live;
    frame.title = $('img', box).alt;
    frame.tabIndex = -1;
    frame.referrerPolicy = 'no-referrer';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    box.classList.add('wait');
    frame.addEventListener('load', () => { box.classList.remove('wait'); box.classList.add('ready'); });
    btn.before(frame);
    fit();
  };
  const on = (v) => {
    if (v) load();
    box.classList.toggle('on', v);
    $('[data-off]', btn).hidden = v;
    $('[data-on]', btn).hidden = !v;
    if (frame) frame.tabIndex = v ? 0 : -1;
  };
  btn.addEventListener('click', () => on(!box.classList.contains('on')));
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') on(false); });
  new ResizeObserver(fit).observe(box);
  // tuđa stranica učitava se tek kad je rad otvoren, a gasi kad se zatvori
  box.start = () => { if (!navigator.connection?.saveData) load(); };
  box.stop = () => { on(false); frame?.remove(); frame = null; box.classList.remove('wait', 'ready'); };
}

/* ---------- FitFolio: svaki označeni set diže kilažu ---------- */
{
  const gym = $('#gym'), out = $('#lift'), sets = $$('.set', gym);
  const text = (n) => Math.round(n).toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'de-DE');
  let at = 540, touched = false, id = 0;
  const count = () => {
    const to = 540 * sets.filter((b) => b.getAttribute('aria-pressed') === 'true').length, from = at, t0 = performance.now();
    cancelAnimationFrame(id);
    if (calm.matches) { at = to; out.textContent = text(to); return; }
    const frame = (now) => {
      const p = clamp((now - t0) / 700, 0, 1);
      at = from + (to - from) * (1 - (1 - p) ** 4);
      out.textContent = text(at);
      if (p < 1) id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    out.parentNode.animate([{ transform: 'none' }, { transform: `translateY(${to > from ? -26 : 14}px)`, easing: 'cubic-bezier(.3, 0, .3, 1)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  };
  const toggle = (b) => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); count(); };
  sets.forEach((b) => b.addEventListener('click', () => { touched = true; toggle(b); }));
  once(gym, () => setTimeout(() => { if (!touched) toggle(sets[1]); }, 900), 0.6);
}

/* ---------- mreža aplikacija: radnja u jednoj aplikaciji otputuje u portal ---------- */
{
  const net = $('#net'), list = $('#log'), hub = $('.hub', net), votes = [27, 21, 30];
  const step = { rooms: 0, exams: 0, teach: 0, vote: 0 };
  let touched = false, last = Promise.resolve();
  const show = (k) => {
    const m = $(`.m-${k}`, net), n = step[k];
    for (const el of $$('[data-at]', m)) { el.classList.toggle('on', el.dataset.at <= n); el.classList.toggle('new', n > 0 && +el.dataset.at === n); }
    if (k === 'teach') { const row = $('[data-live-h]', m), v = 24 + n * 2; row.style.setProperty('--v', v / 30); $('b span', row).textContent = v; }
    if (k === 'vote') { const yes = n ? votes[n - 1] : 0; $$('circle', m).forEach((c, i) => { c.style.transitionDelay = `${i * 14}ms`; c.setAttribute('class', n ? (i < yes ? 'yes' : 'no') : ''); }); $('text', m).textContent = n ? yes : 0; }
  };
  const arrive = (text) => {
    const li = Object.assign(document.createElement('li'), { textContent: text });
    list.prepend(li);
    while (list.children.length > 3) list.lastElementChild.remove();
    if (calm.matches) return;
    list.animate([{ transform: `translateY(${-li.offsetHeight}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    hub.animate([{ transform: 'none' }, { transform: 'scale(1.025)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
  };
  const act = async (k) => {
    step[k] = (step[k] % 3) + 1;
    show(k);
    const text = log[k][step[k] - 1], joint = $(`.j-${k}`, net);
    let trip;
    if (!calm.matches) {
      const css = getComputedStyle(joint), [a, b] = ['--a', '--b'].map((v) => `rotate(${css.getPropertyValue(v)})`);
      trip = $('circle', joint).animate([{ transform: a, opacity: 1 }, { transform: b, opacity: 1 }], { duration: 620, delay: 160, easing: 'cubic-bezier(.45, 0, .4, 1)' }).finished.catch(() => {});
    }
    // i kod brzih dodira poruke stižu redom kojim su poslane
    last = Promise.all([last, trip]).then(() => arrive(text));
    await last;
  };
  const names = Object.keys(step);
  names.forEach(show);
  $$('.mod[data-m]', net).forEach((m) => m.addEventListener('click', () => { touched = true; list.setAttribute('aria-live', 'polite'); act(m.dataset.m); }));
  // moduli se slože kad mreža dođe na ekran, pa svaka aplikacija jednom javi nešto portalu
  once(net, async () => {
    net.classList.add('on');
    if (calm.matches) return;
    await new Promise((r) => setTimeout(r, 1300));
    for (const k of names) { if (touched) return; await act(k); await new Promise((r) => setTimeout(r, 420)); }
  }, 0.4);
}

/* ---------- poruka u narudžbu: riječi lete na papir ---------- */
{
  const stage = $('#order'), msg = $('#msg'), paper = $('#paper'), body = $('#slip'), meta = $('#slipMeta'), tabs = $$('.tabs button', stage);
  let run = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
  const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  const spot = (el) => { const a = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, h: r.height }; };
  const write = (i) => {
    $$('.fly', stage).forEach((f) => f.remove());
    msg.replaceChildren(...orders[i].text.split(/(\[[^\]]+\])/).filter(Boolean).map((s) => (s[0] === '[' ? make('mark', s.slice(1, -1)) : s)));
    body.replaceChildren();
    meta.replaceChildren();
  };
  const fly = (mark, to) => {
    const f = make('span', to.textContent), a = spot(mark), size = parseFloat(getComputedStyle(mark).fontSize), small = parseFloat(getComputedStyle(to).fontSize);
    f.className = 'fly';
    f.style.fontSize = `${size}px`;
    stage.append(f);
    const range = document.createRange();
    range.selectNodeContents(to);
    const b = spot(range), k = small / size;
    const mid = [(a.x + b.x) / 2, Math.min(a.y, b.y) - 40];
    f.animate([
      { transform: `translate(${a.x}px, ${a.y}px)` },
      { transform: `translate(${mid[0]}px, ${mid[1]}px) scale(${(1 + k) / 2}) rotate(-4deg)`, offset: 0.45 },
      { transform: `translate(${b.x}px, ${b.y}px) scale(${k})` },
    ], { duration: 620, easing: 'cubic-bezier(.45, 0, .25, 1)', fill: 'both' }).finished.then(() => { f.remove(); to.classList.remove('ink'); }, () => {});
  };
  // novi redak: papir se izdigne iz pisača za visinu retka
  const print = (tag, cells, marks) => {
    const [wrap, a, b] = tag === 'tr' ? ['tr', 'td', 'td'] : ['div', 'dt', 'dd'];
    const row = document.createElement(wrap), one = make(a, cells[0]), two = make(b, cells[1]);
    row.append(one, two);
    const h0 = paper.offsetHeight;
    (tag === 'tr' ? body : meta).append(row);
    if (calm.matches) return;
    const pairs = tag === 'tr' ? [[marks[0], two], [marks[1], one]] : [[marks[0], two]];
    for (const [m, cell] of pairs) if (m) { cell.classList.add('ink'); fly(m, cell); }
    paper.animate([{ transform: `translateY(${paper.offsetHeight - h0}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  };
  const read = async (i) => {
    const me = ++run, o = orders[i];
    write(i);
    await wait(600);
    const marks = $$('mark', msg);
    let m = 0;
    for (const [tag, cells, n] of [...o.rows.map((r) => ['tr', r, 2]), ...o.meta.map((r) => ['div', r, 1])]) {
      if (me !== run) return;
      const mine = marks.slice(m, m += n);
      mine.forEach((x) => x.classList.add('hit'));
      await wait(260);
      if (me !== run) return;
      print(tag, cells, mine);
      await wait(620);
    }
  };
  tabs.forEach((b, i) => b.addEventListener('click', () => { tabs.forEach((x) => x.setAttribute('aria-pressed', x === b)); read(i); }));
  write(0);
  once(stage, () => { if (!run) read(0); });
}

/* ---------- upit ---------- */
{
  const form = $('#form'), sent = $('#sent'), copy = $('#copy');
  const fields = [[form.elements.name, t.needName], [form.elements.message, t.needMsg]];
  const check = ([el, text], force) => {
    const bad = !el.value.trim();
    if (bad && !force) return bad;
    el.setAttribute('aria-invalid', bad);
    $(`#${el.id}-e`).textContent = bad ? text : '';
    return bad;
  };
  fields.forEach((f) => f[0].addEventListener('input', () => { if (f[0].getAttribute('aria-invalid') === 'true') check(f, true); }));
  const compose = () => `${form.elements.type.value}\n\n${form.elements.message.value.trim()}\n\n${form.elements.name.value.trim()}`;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => check(f, true));
    if (bad.length) { sent.textContent = ''; copy.hidden = true; bad[0][0].focus(); return; }
    location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(`${t.subject}: ${form.elements.name.value.trim()}`)}&body=${encodeURIComponent(compose())}`;
    sent.textContent = t.opened;
    copy.hidden = false;
  });
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(compose()); sent.textContent = `${t.copied} ${form.dataset.mail}`; } catch { form.elements.message.focus(); form.elements.message.select(); }
  });
}

/* ---------- adresa s imenom rada otvara taj rad ---------- */
if (works.has(location.hash.slice(1))) openFull(location.hash.slice(1));

/* ---------- skice: ptica i heroj ---------- */
{
  // oko prati miš ili dodir, a dok se piše upit gleda u polje
  const alive = $$('.ziva');
  if (!calm.matches && alive.length) {
    const look = (x, y) => {
      for (const b of alive) {
        const eye = $('.b-eye', b), r = eye.getBoundingClientRect(), dx = x - r.x - r.width / 2, dy = y - r.y - r.height / 2, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 220) * 1.5;
        eye.style.translate = `${(dx / d) * m}px ${(dy / d) * m}px`;
      }
    };
    addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
    $('#form').addEventListener('focusin', (e) => { const r = e.target.getBoundingClientRect(); look(r.x + r.width / 3, r.y + r.height / 2); });
  }

  // natpis: pri skrolu se smanji i sjedne na mjesto logotipa u zaglavlju
  const word = $('.d-natpis .h-word');
  if (word) {
    const svg = $('.natpis', word), mark = $('.logo .natpis');
    let way = 1, small = 1;
    const dock = () => {
      const p = clamp(scrollY / way, 0, 1);
      if (!calm.matches) svg.style.transform = `scale(${1 - (1 - small) * p})`;
      document.documentElement.classList.toggle('docked', p === 1);
    };
    const measure = () => {
      const m = mark.getBoundingClientRect();
      small = m.height / svg.clientHeight;
      way = Math.max(1, word.getBoundingClientRect().bottom + scrollY - m.bottom);
      dock();
    };
    addEventListener('scroll', dock, { passive: true });
    addEventListener('resize', measure);
    measure();
  }

  // uzorak: pločica se okrene pod mišem, a dodir pošalje val kroz cijeli uzorak
  const turn = (g, wait = 0) => {
    const p = $('path', g);
    p.style.transitionDelay = `${wait}ms`;
    p.style.setProperty('--a', `${parseFloat(p.style.getPropertyValue('--a')) + 90}deg`);
  };
  for (const g of $$('.tile')) {
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') turn(g); });
    g.addEventListener('click', () => {
      const at = (el) => { const r = $('rect', el).getBoundingClientRect(); return [r.x, r.y, r.width]; };
      const [x, y, w] = at(g);
      for (const o of $$('.tile', g.closest('svg'))) { const [a, b] = at(o); turn(o, calm.matches ? 0 : (Math.hypot(a - x, b - y) / w) * 70); }
    });
  }
  const strips = $$('.traka');
  if (strips.length) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('tu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12%' });
    strips.forEach((x) => io.observe(x));
  }
}
