// Slova SEKORA nacrtana kao funkcije širine i visine. Potez ostaje iste debljine
// dok se slovo širi, pa svako slovo može postati veći ili manji prozor.
const n = (v) => +v.toFixed(2);

const metrics = (w, h) => {
  const s = Math.min(w * 0.365, h * 0.4); // okomiti potez
  const b = h * 0.235; // vodoravni potez
  return { s, b, g: (h - 3 * b) / 2 };
};

const draw = {
  S(w, h) {
    const { s, b, g } = metrics(w, h);
    const rx = Math.min(w * 0.42, h * 0.26), ry = Math.min((2 * b + g) / 2, h * 0.27);
    const ix = Math.min(s * 0.35, g * 0.5), iy = g / 2;
    return `M${n(rx)} 0H${n(w - rx)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w)} ${n(ry)}V${n(b + g * 0.75)}H${n(w - s)}V${n(b + iy)}A${n(ix)} ${n(iy)} 0 0 0 ${n(w - s - ix)} ${n(b)}H${n(s + ix)}A${n(ix)} ${n(iy)} 0 0 0 ${n(s)} ${n(b + iy)}A${n(ix)} ${n(iy)} 0 0 0 ${n(s + ix)} ${n(b + g)}H${n(w - rx)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w)} ${n(b + g + ry)}V${n(h - ry)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w - rx)} ${n(h)}H${n(rx)}A${n(rx)} ${n(ry)} 0 0 1 0 ${n(h - ry)}V${n(h - b - g * 0.75)}H${n(s)}V${n(h - b - iy)}A${n(ix)} ${n(iy)} 0 0 0 ${n(s + ix)} ${n(h - b)}H${n(w - s - ix)}A${n(ix)} ${n(iy)} 0 0 0 ${n(w - s)} ${n(h - b - iy)}A${n(ix)} ${n(iy)} 0 0 0 ${n(w - s - ix)} ${n(2 * b + g)}H${n(rx)}A${n(rx)} ${n(ry)} 0 0 1 0 ${n(2 * b + g - ry)}V${n(ry)}A${n(rx)} ${n(ry)} 0 0 1 ${n(rx)} 0Z`;
  },
  E(w, h) {
    const { s, b, g } = metrics(w, h);
    return `M0 0H${n(w)}V${n(b)}H${n(s)}V${n(b + g)}H${n(w * 0.93)}V${n(2 * b + g)}H${n(s)}V${n(h - b)}H${n(w)}V${n(h)}H0Z`;
  },
  K(w, h) {
    const { s } = metrics(w, h);
    const t = Math.min(s * 1.18, w * 0.42); // vodoravna debljina kraka
    const jx = s + t * 0.62, m = (w - jx) / (h / 2), tx = w - t * 1.02;
    const y = Math.min(h * 0.42, Math.max(0, (tx - s) / m));
    return `M0 0H${n(s)}V${n(y)}L${n(tx)} 0H${n(w)}L${n(jx)} ${n(h / 2)}L${n(w)} ${n(h)}H${n(tx)}L${n(s)} ${n(h - y)}V${n(h)}H0Z`;
  },
  O(w, h) {
    const { s, b } = metrics(w, h);
    const rx = Math.min(w / 2, h * 0.36), ry = h * 0.3;
    const cw = w - 2 * s, cr = Math.min(cw / 2, h * 0.12), cy = Math.min(h * 0.12, cr * 1.4);
    return `M${n(rx)} 0H${n(w - rx)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w)} ${n(ry)}V${n(h - ry)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w - rx)} ${n(h)}H${n(rx)}A${n(rx)} ${n(ry)} 0 0 1 0 ${n(h - ry)}V${n(ry)}A${n(rx)} ${n(ry)} 0 0 1 ${n(rx)} 0ZM${n(s + cr)} ${n(b)}A${n(cr)} ${n(cy)} 0 0 0 ${n(s)} ${n(b + cy)}V${n(h - b - cy)}A${n(cr)} ${n(cy)} 0 0 0 ${n(s + cr)} ${n(h - b)}H${n(w - s - cr)}A${n(cr)} ${n(cy)} 0 0 0 ${n(w - s)} ${n(h - b - cy)}V${n(b + cy)}A${n(cr)} ${n(cy)} 0 0 0 ${n(w - s - cr)} ${n(b)}Z`;
  },
  R(w, h) {
    const { s, b } = metrics(w, h);
    const rx = Math.min(w * 0.44, h * 0.28), ry = h * 0.24;
    const y1 = h * 0.565, k = Math.min(w * 0.13, h * 0.07); // zarez u struku
    const c1 = b, c2 = h * 0.385, cx = Math.min((w - 2 * s) / 2, (c2 - c1) / 2), leg = h * 0.62;
    return `M0 0H${n(w - rx)}A${n(rx)} ${n(ry)} 0 0 1 ${n(w)} ${n(ry)}V${n(y1 - k * 1.7)}A${n(k * 1.5)} ${n(k * 1.7)} 0 0 1 ${n(w - k * 1.5)} ${n(y1)}A${n(k * 1.5)} ${n(k * 1.7)} 0 0 1 ${n(w)} ${n(y1 + k * 1.7)}V${n(h)}H${n(w - s)}V${n(leg)}H${n(s)}V${n(h)}H0ZM${n(s)} ${n(c1)}V${n(c2)}H${n(w - s - cx)}A${n(cx)} ${n((c2 - c1) / 2)} 0 0 0 ${n(w - s - cx)} ${n(c1)}Z`;
  },
  A(w, h) {
    const { s, b } = metrics(w, h);
    const top = Math.min(w * 0.235, h * 0.2), q = (y) => top * (1 - y / h); // kosi vanjski rub
    const c1 = b, c2 = h * 0.56, leg = h * 0.775;
    const l = (y) => s + q(y) * 0.86, mid = w / 2;
    const ap = Math.max(1, (w - 2 * l(c1)) / 2);
    return `M${n(top)} 0H${n(w - top)}L${n(w)} ${n(h)}H${n(w - s)}L${n(w - l(leg) + s * 0.06)} ${n(leg)}H${n(l(leg) - s * 0.06)}L${n(s)} ${n(h)}H0ZM${n(mid - ap)} ${n(c1)}L${n(Math.min(mid - 1, l(c2) - s * 0.02))} ${n(c2)}H${n(Math.max(mid + 1, w - l(c2) + s * 0.02))}L${n(mid + ap)} ${n(c1)}Z`;
  },
};

export const WORD = [...'SEKORA'];
export const BASE = { S: 0.98, E: 0.86, K: 1.04, O: 1.04, R: 1.0, A: 1.1 };
export const letterPath = (c, w, h) => draw[c](w, h);

// Raspored slova na zadanu ukupnu širinu; `focus` povećava pojedina slova.
export function layout(W, gap, focus = [1, 1, 1, 1, 1, 1]) {
  const f = WORD.map((c, i) => BASE[c] * focus[i]);
  const unit = (W - gap * (WORD.length - 1)) / f.reduce((a, b) => a + b, 0);
  let x = 0;
  return f.map((v) => { const w = v * unit, r = { x, w }; x += w + gap; return r; });
}

// Statični logotip (navigacija, favicon, prikaz bez JavaScripta).
export function wordSvg(W, H, gap, attrs = '') {
  const L = layout(W, gap);
  return `<svg viewBox="0 0 ${W} ${H}" ${attrs}>${L.map((l, i) => `<path transform="translate(${n(l.x)} 0)" fill-rule="evenodd" d="${letterPath(WORD[i], l.w, H)}"/>`).join('')}</svg>`;
}
