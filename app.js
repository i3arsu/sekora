import { WORD, layout, letterPath } from './letters.js?v=2d4a1cc1';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { word: projects, orders, where, t } = JSON.parse($('#data').textContent);
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- riječ kao prozor ---------- */
const word = $('#word');
const capText = $('#capText');
const pauseBtn = $('#pause');

const letters = WORD.map((c, i) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'l';
  const solo = new Image();
  solo.className = 'solo';
  solo.alt = '';
  el.append(solo);
  word.append(el);
  return { c, i, el, solo, f: 1, v: 0, project: null, layer: null };
});
const ring = Object.assign(document.createElement('i'), { className: 'focus-ring' });
word.append(ring);
word.classList.add('live-word');

let W = 0, H = 0, gap = 0, wide = 2.05, rest = 0.84;
let focus = -1, soloId = null, queue = 0, raf = 0, last = 0;
let paused = false, hovering = false, visible = true, timer = 0;

function sizeLayer(l) {
  const { layer, project } = l;
  if (!layer) return;
  const img = layer.firstChild;
  const ratio = img.naturalHeight / img.naturalWidth || 1;
  // slika mora pokriti i najšire i najviše stanje slova
  const maxW = W * 0.36;
  const w = Math.max(project.zoom * H, maxW, H / ratio);
  layer.w = w;
  layer.style.width = `${w}px`;
  img.style.setProperty('--pan', `${Math.min(0, H - w * ratio)}px`);
}

async function show(l, project, instant) {
  const img = new Image();
  img.alt = '';
  img.src = project.src;
  try { await img.decode(); } catch { return; }
  const layer = document.createElement('div');
  layer.className = instant ? 'lay' : 'lay up';
  layer.append(img);
  const old = l.layer;
  l.solo.before(layer);
  l.layer = layer;
  l.project = project;
  l.el.setAttribute('aria-label', `${t.open}: ${project.name}`);
  sizeLayer(l);
  place(l);
  if (!instant) {
    layer.getBoundingClientRect();
    layer.classList.remove('up');
    old?.classList.add('out');
  }
  if (old) setTimeout(() => old.remove(), instant ? 0 : 800);
  if (l.i === focus) caption();
}

function place(l) {
  if (!l.layer || !l.w) return;
  const x = clamp(l.w / 2 - l.project.focus * l.layer.w, l.w - l.layer.w, 0);
  l.layer.style.translate = `${x.toFixed(1)}px 0`;
}

function paint() {
  const L = layout(W, gap, letters.map((l) => l.f));
  letters.forEach((l, i) => {
    const { x, w } = L[i];
    l.x = x; l.w = w;
    l.el.style.width = `${w}px`;
    l.el.style.transform = `translateX(${x.toFixed(2)}px)`;
    l.el.style.clipPath = `path(evenodd, "${letterPath(l.c, w, H)}")`;
    if (soloId) l.solo.style.transform = `translateX(${(-x).toFixed(2)}px)`;
    place(l);
  });
  if (soloId) capText.style.transform = 'none';
  const f = letters[focus];
  if (f) {
    const max = capText.parentNode.clientWidth - capText.offsetWidth - (innerWidth > 760 ? 130 : 110);
    capText.style.transform = `translateX(${clamp(f.x, 0, Math.max(0, max)).toFixed(1)}px)`;
    ring.style.width = `${f.w}px`;
    ring.style.transform = `translateX(${f.x}px)`;
  }
}

function step(now) {
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  let busy = false;
  for (const l of letters) {
    const target = focus < 0 ? 1 : l.i === focus ? wide : rest;
    l.v += ((target - l.f) * 130 - l.v * 17) * dt;
    l.f = Math.max(0.15, l.f + l.v * dt);
    if (Math.abs(target - l.f) > 0.002 || Math.abs(l.v) > 0.01) busy = true;
    else { l.f = target; l.v = 0; }
  }
  paint();
  raf = busy ? requestAnimationFrame(step) : 0;
}

function wake() {
  if (calm.matches) {
    letters.forEach((l) => { l.f = focus < 0 ? 1 : l.i === focus ? wide : rest; });
    paint();
  } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
}

function caption() {
  const p = soloId ? byId[soloId] : letters[focus]?.project;
  if (!p) return;
  capText.replaceChildren(Object.assign(document.createElement('b'), { textContent: p.name }), Object.assign(document.createElement('span'), { textContent: p.kind }));
}

function setFocus(i) {
  if (i === focus) return;
  focus = i;
  caption();
  wake();
}

// Sljedeći projekt koji trenutno nije ni u jednom slovu; radi s bilo kojim brojem projekata.
function nextProject() {
  const shown = new Set(letters.map((l) => l.project?.id));
  for (let n = 0; n < projects.length; n++) {
    const p = projects[queue++ % projects.length];
    if (!shown.has(p.id)) return p;
  }
  return projects[queue++ % projects.length];
}

function tick() {
  clearTimeout(timer);
  if (paused || hovering || soloId || !visible || document.hidden || calm.matches) return;
  timer = setTimeout(() => {
    const i = (focus + 1) % letters.length;
    setFocus(i);
    show(letters[i], nextProject());
    tick();
  }, 2900);
}

function solo(id) {
  if (id === soloId) return;
  soloId = id;
  document.body.classList.toggle('solo-page', !!id);
  document.body.style.backgroundColor = id ? byId[id].color : '';
  if (id) {
    letters.forEach((l) => { l.solo.src = byId[id].wide; });
    setFocus(-1);
    paint();
  }
  caption();
  word.classList.toggle('solo-on', !!id);
  tick();
}

function measure() {
  const r = word.getBoundingClientRect();
  if (r.width === W && r.height === H) return;
  W = r.width; H = r.height;
  gap = Math.max(4, W * 0.0095);
  // na uskom ekranu slova se manje razvlače da riječ ostane čitljiva
  [wide, rest] = W < 600 ? [1.6, 0.9] : [2.05, 0.84];
  letters.forEach((l) => { l.solo.style.width = `${W}px`; l.solo.style.height = `${H}px`; sizeLayer(l); });
  paint();
}

const letterAt = (clientX) => {
  const x = clientX - word.getBoundingClientRect().left;
  return letters.find((l) => x < l.x + l.w + gap / 2) ?? letters.at(-1);
};

word.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  hovering = true;
  clearTimeout(timer);
  setFocus(letterAt(e.clientX).i);
});
word.addEventListener('pointerleave', () => { hovering = false; tick(); });
word.addEventListener('focusin', (e) => {
  const l = letters.find((x) => x.el === e.target);
  if (l && e.target.matches(':focus-visible')) { hovering = true; clearTimeout(timer); setFocus(l.i); }
});
word.addEventListener('focusout', () => { hovering = false; tick(); });
word.addEventListener('click', (e) => {
  const l = e.detail ? letterAt(e.clientX) : letters.find((x) => x.el === e.target);
  if (l?.project) go(l.project.id, l);
});

for (const a of $$('#names a')) {
  a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') solo(a.dataset.id); });
  a.addEventListener('pointerleave', () => solo(null));
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) solo(a.dataset.id); });
  a.addEventListener('blur', () => solo(null));
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(a.dataset.id, letters[3]);
  });
}

function setPaused(v) {
  paused = v;
  word.classList.toggle('paused', v);
  pauseBtn.textContent = v ? t.play : t.pause;
  tick();
}
pauseBtn.addEventListener('click', () => setPaused(!paused));
pauseBtn.hidden = calm.matches;
calm.addEventListener('change', () => { pauseBtn.hidden = calm.matches; wake(); tick(); });
document.addEventListener('visibilitychange', tick);
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  word.classList.toggle('paused', !visible || paused);
  tick();
}).observe(word);
new ResizeObserver(measure).observe(word);

/* ---------- prolaz kroz slovo do projekta ---------- */
const PIVOT = { S: [0.5, 0.5], E: [0.18, 0.5], K: [0.18, 0.5], O: [0.16, 0.5], R: [0.18, 0.5], A: [0.5, 0.67] };
let travelling = false;

function go(id, l) {
  if (travelling) return;
  if (calm.matches) return openWork(id);
  travelling = true;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'portal');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('fill', byId[id].color);
  path.setAttribute('fill-rule', 'evenodd');
  path.setAttribute('d', letterPath(l.c, l.w, H));
  svg.append(path);
  document.body.append(svg);
  const r = word.getBoundingClientRect();
  const [px, py] = [PIVOT[l.c][0] * l.w, PIVOT[l.c][1] * H];
  const from = [r.left + l.x + px, r.top + py];
  const to = [innerWidth / 2, innerHeight / 2];
  // najtanji potez oko središta mora prekriti cijeli ekran
  const thin = Math.min(l.w * 0.12, H * 0.08);
  const max = Math.hypot(innerWidth, innerHeight) / 2 / thin;
  const D = 720, t0 = performance.now();
  const frame = (now) => {
    const p = clamp((now - t0) / D, 0, 1);
    const k = Math.exp(Math.log(max) * p * p * (1.6 - 0.6 * p));
    const m = 1 - (1 - p) ** 2;
    const x = from[0] + (to[0] - from[0]) * m, y = from[1] + (to[1] - from[1]) * m;
    path.setAttribute('transform', `translate(${x - px * k} ${y - py * k}) scale(${k})`);
    path.setAttribute('opacity', clamp(p * 6, 0, 1));
    if (p < 1) return requestAnimationFrame(frame);
    solo(null);
    openWork(id);
    svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 60, fill: 'both' }).finished.then(() => { svg.remove(); travelling = false; });
  };
  requestAnimationFrame(frame);
}

/* ---------- pokretanje ---------- */
measure();
if (!calm.matches) letters.forEach((l, i) => { l.f = i ? 0.18 : 7; });
paint();
letters.forEach((l) => show(l, nextProject(), true));
setPaused(false);
if (calm.matches) { focus = -1; } else { focus = -1; wake(); setTimeout(() => { if (focus < 0) setFocus(2); tick(); }, 1300); }

/* ---------- zaglavlje poprima boju onoga što je ispod njega ---------- */
{
  const top = $('.top'), zones = $$('[data-bar]');
  let queued = false;
  const paintBar = () => {
    queued = false;
    document.documentElement.classList.toggle('scrolled', scrollY > word.offsetHeight * 0.9);
    const h = top.offsetHeight, w = document.documentElement.clientWidth, mid = w / 2;
    const boxes = zones.map((z) => [z.dataset.bar || (scrollY > 2 ? document.body.style.backgroundColor || '#fff' : 'transparent'), z.getBoundingClientRect()]);
    const at = (x, y) => boxes.findLast(([, b]) => b.top <= y && b.bottom > y && b.left <= x && b.right > x)?.[0] ?? 'transparent';
    const row = (y) => [at(1, y), at(w - 2, y)];
    const a = row(0), b = row(h - 1);
    // granica dvaju polja koja upravo prolazi kroz zaglavlje
    const edge = a.join() === b.join() ? h : Math.min(h, ...boxes.map(([, x]) => x.top).filter((y) => y > 0 && y < h));
    const band = ([l, r]) => `linear-gradient(90deg, ${l} ${mid}px, ${r} ${mid}px)`;
    top.style.background = `${band(a)} 0 0 / 100% ${edge}px no-repeat, ${band(b)} 0 ${edge}px / 100% ${h - edge}px no-repeat`;
    top.classList.toggle('dark', (edge > h / 2 ? a : b)[0] === '#000');
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paintBar); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  new MutationObserver(ask).observe(document.body, { attributeFilter: ['style'] });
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
  const end = () => { d.close(); $('.live', d)?.stop(); };
  if (!now && origin?.isConnected && !calm.matches) reveal(d, true).then(end, end);
  else end();
}
// natrag u pregledniku zatvara rad, a gumb i Esc rade isto što i natrag
const leave = () => { if (history.state?.rad) history.back(); else { history.replaceState(null, '', location.pathname); shut(); } };
addEventListener('popstate', () => { const id = location.hash.slice(1); if (byId[id]) openFull(id); else shut(); });
for (const d of $$('.full')) {
  $('.shut', d).addEventListener('click', leave);
  d.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const id = a.hash.slice(1);
  if (byId[id]) { e.preventDefault(); openWork(id, a); return; }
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

/* ---------- web: stranica pod prstom se širi ---------- */
{
  const strips = $$('.strip'), slim = matchMedia('(max-width: 760px)');
  let touched = false;
  const widen = (s) => strips.forEach((x) => x.classList.toggle('on', x === s));
  for (const s of strips) {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { touched = true; widen(s); } });
    s.addEventListener('focus', () => { if (s.matches(':focus-visible')) { touched = true; widen(s); } });
    // na mobitelu prvi dodir rastvori stranicu, drugi je otvori preko cijelog ekrana
    s.addEventListener('click', (e) => {
      touched = true;
      if (slim.matches && e.detail && !s.classList.contains('on')) { e.preventDefault(); widen(s); }
    });
  }
  // jednom prođe kroz sve da se vidi da se šire
  once($('#strips'), () => { if (!calm.matches) [1, 2, 3, 0].forEach((n, i) => setTimeout(() => { if (!touched) widen(strips[n]); }, 500 + i * 620)); }, 0.5);
}

/* ---------- vještine i gdje su korištene ---------- */
{
  const out = $('#skOut'), list = $('ul', out), title = $('p', out), side = $('.sk-side');
  const btns = $$('#sk button'), narrow = matchMedia('(max-width: 760px)');
  let now = null;
  const pick = (b) => {
    if (b === now) return;
    now?.setAttribute('aria-pressed', 'false');
    now = b;
    b.setAttribute('aria-pressed', 'true');
    const used = b.dataset.w.split(' ').map((k) => where[k]);
    b.style.setProperty('--c', used[0].color);
    title.replaceChildren(Object.assign(document.createElement('b'), { textContent: b.textContent }), `, ${t.used}`);
    list.replaceChildren(...used.map((u) => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = u.href;
      a.textContent = u.name;
      a.style.setProperty('--c', u.color);
      li.append(a);
      return li;
    }));
  };
  // na mobitelu odgovor stoji odmah ispod grupe u kojoj je pojam
  const put = (b) => (narrow.matches ? b.closest('div').append(out) : side.append(out));
  for (const b of btns) {
    b.addEventListener('click', () => steady(b, () => { pick(b); put(b); }));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !narrow.matches) pick(b); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible') && !narrow.matches) pick(b); });
  }
  out.hidden = false;
  const first = btns.find((b) => b.textContent === 'Next.js') ?? btns[0];
  pick(first);
  put(first);
  narrow.addEventListener('change', () => put(now));
}

/* ---------- riječ na kraju: slova se šire pod pokazivačem ---------- */
{
  const box = $('#endWord'), svg = $('svg', box), paths = $$('path', svg);
  const f = WORD.map(() => 1), v = WORD.map(() => 0);
  let w = 0, h = 0, hot = -1, id = 0, then = 0, L = [];
  const draw = () => {
    L = layout(w, Math.max(4, w * 0.0095), f);
    L.forEach((l, i) => {
      paths[i].setAttribute('transform', `translate(${l.x.toFixed(2)} 0)`);
      paths[i].setAttribute('d', letterPath(WORD[i], l.w, h));
    });
  };
  const run = (at) => {
    const dt = Math.min(0.032, (at - then) / 1000 || 0.016);
    then = at;
    let busy = false;
    f.forEach((x, i) => {
      const to = hot < 0 ? 1 : i === hot ? 1.9 : 0.86;
      v[i] += ((to - x) * 130 - v[i] * 15) * dt;
      f[i] = Math.max(0.2, x + v[i] * dt);
      if (Math.abs(to - f[i]) > 0.002 || Math.abs(v[i]) > 0.01) busy = true;
    });
    draw();
    id = busy ? requestAnimationFrame(run) : 0;
  };
  const heat = (i) => {
    if (i === hot || calm.matches) return;
    hot = i;
    if (!id) { then = performance.now(); id = requestAnimationFrame(run); }
  };
  box.addEventListener('pointermove', (e) => {
    const x = e.clientX - box.getBoundingClientRect().left;
    heat(L.findIndex((l) => x < l.x + l.w + 6));
  });
  box.addEventListener('pointerleave', () => heat(-1));
  new ResizeObserver(([e]) => {
    w = e.contentRect.width;
    h = e.contentRect.height;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    draw();
  }).observe(box);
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

/* ---------- jedna prijava ---------- */
{
  const btn = $('#sso'), doors = $('#doors');
  let touched = false;
  const toggle = () => {
    const v = doors.classList.toggle('open');
    btn.setAttribute('aria-pressed', v);
    btn.textContent = v ? t.signOut : t.signIn;
  };
  btn.addEventListener('click', () => { touched = true; toggle(); });
  once(doors, () => setTimeout(() => { if (!touched) toggle(); }, 900), 0.6);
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
if (byId[location.hash.slice(1)]) openFull(location.hash.slice(1));
