// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// The pen: the material, the shapes, the faces. Everything is drawn on a 100 × 100 sheet with 0,0 in the middle.
const TAU = Math.PI * 2, { sin, cos, abs, min, max, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (a, b, x) => sin(clamp((x - a) / (b - a)) * PI);
const spring = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * cos(t * 11);
const n = (v) => +v.toFixed(2);
const rnd = (i) => { const x = sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

// light, main, deep, edge
const COLORS = {
  coral: ["#ffc2a1", "#ff7d5c", "#c93a3f", "#ffd9b8"], orange: ["#ffcf8f", "#ff9140", "#d14a1e", "#ffe2a8"],
  rose: ["#ffb9cf", "#ff5f92", "#b81f63", "#ffc9e0"], pink: ["#ffdbe6", "#ff9fbd", "#d4587f", "#ffeaf1"],
  mint: ["#c5f7df", "#4fd3a5", "#11806f", "#dcffe9"], teal: ["#b4f1f2", "#37bfc9", "#0f6a86", "#d2fdff"],
  sky: ["#c4e6ff", "#559ffb", "#1f4fc0", "#cfe9ff"], lapis: ["#b3c5ff", "#4a68f5", "#2029a6", "#c8d4ff"],
  violet: ["#e0c9ff", "#9a68f8", "#5222b8", "#ead9ff"], night: ["#aab0ea", "#5a60bd", "#272a73", "#c3c8ff"],
  red: ["#ffab95", "#f23d3d", "#9c0f2e", "#ffb9a0"], stone: ["#9aa3b8", "#4a5268", "#1c2133", "#b9c4dd"],
  lilac: ["#f0dcff", "#c792ee", "#8044b4", "#f7eaff"], pearl: ["#ffffff", "#e9ecf5", "#a9b1c9", "#ffffff"],
  moss: ["#e4f2b4", "#a4cb5c", "#567f2a", "#f0fbc9"], cocoa: ["#f5d7b2", "#d0965f", "#7c4822", "#fbe6ca"],
  onyx: ["#5b5f6e", "#23252e", "#08090d", "#8b91a8"],
  tone1: ["#ffeadd", "#fcd2b8", "#d99a7c", "#fff3ea"], tone2: ["#f8d9c0", "#e6b48e", "#b47a55", "#fbe7d6"], tone3: ["#e3b796", "#c08a63", "#85542f", "#efcfb4"], tone4: ["#bb8b6c", "#8f5d3f", "#57321d", "#d3a88c"], tone5: ["#8b6250", "#573729", "#2c1811", "#a97f6c"],
  sand: ["#fff0d2", "#f6c982", "#c17f3a", "#fff6e2"],
};
const INK = "#1a1026";

// ── pen ──
let out = "", used = new Set(), uid = "e", morph = null, lastBody = null;
const put = (s) => { out += s; };
const g = (tr, fn, o = 1) => { if (o <= 0.01) return; put(`<g transform="${tr}"${o < 1 ? ` opacity="${n(o)}"` : ""}>`); fn(); put("</g>"); };
const at = (x, y, fn, r = 0, sx = 1, sy = sx, o = 1) => g(`translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(sx)} ${n(sy)})`, fn, o);
const closed = (p) => { let d = ""; const N = p.length; for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N], m = `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; d += i ? `Q${n(a[0])} ${n(a[1])} ${m}` : `M${m}`; } const a = p[0], b = p[1]; return d + `Q${n(a[0])} ${n(a[1])} ${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}Z`; };
let skin = null;
const gel = (d, c, shine) => {
  if (skin && skin[c]) c = skin[c];
  used.add(c);
  put(`<path d="${d}" fill="url(#${uid}${c})"/><path d="${d}" fill="url(#${uid}${c}e)"/>`);
  if (shine) { const [x, y, w, h, r] = shine; put(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(h)}" transform="rotate(${r ?? -32} ${n(x)} ${n(y)})" fill="url(#${uid}s)"/>`); }
};
const line = (d, w = 3.4, c = INK, o = 1) => put(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${n(o)}"` : ""}/>`);
const solid = (d, c = INK, o = 1) => put(`<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${n(o)}"` : ""}/>`);
const oval = (x, y, w, h = w, c = INK, o = 1) => put(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(max(0, w))}" ry="${n(max(0, h))}" fill="${c}"${o < 1 ? ` opacity="${n(max(0, o))}"` : ""}/>`);

// ── shapes: every one has the same number of points, so any one can turn into any other ──
const N = 88, polar = (f) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU - PI / 2; return f(a); });
const blob = (k = 2.35, R = 33) => polar((a) => { const c = cos(a), s = sin(a), r = R / (abs(c) ** k + abs(s) ** k) ** (1 / k); return [c * r, s * r]; });
const ROUND = blob(), SOFT = blob(3.4, 30);
const HEART = polar((a) => { const t = a + PI / 2; return [34 * sin(t) ** 3, -(13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * 2.05 - 3]; });
const DROP = ROUND.map(([x, y]) => { const v = (y + 33) / 66; return [x * mix(0.62, 1.1, ss(0, 0.85, v)), y * 1.06 - 1]; });
const PUDDLE = polar((a) => [cos(a) * (43 + 3 * sin(a * 5)), sin(a) * (sin(a) < 0 ? 29 : 11) + 22]);
const spikes = (amp, k = 11, t = 0) => polar((a) => { const r = 30 + amp * (abs(((a * k / TAU + t) % 1 + 1) % 1 * 2 - 1) ** 1.3 * 2 - 0.7); return [cos(a) * r, sin(a) * r]; });
const star5 = (R = 35, q = 0.52) => polar((a) => { const u = abs(((a + PI / 2) * 5 / TAU % 1 + 1) % 1 * 2 - 1); const r = R * mix(q, 1, u ** 1.25); return [cos(a) * r, sin(a) * r + 2]; });
const FLAME = polar((a) => { const s = sin(a), c = cos(a); const v = (s + 1) / 2; return [c * 27 * ss(-0.15, 0.62, v) * (1 - 0.1 * v) + (1 - v) ** 2 * 5, s < 0 ? s * 42 + 4 : s * 29 + 4]; });
const blend = (A, B, t) => t <= 0 ? A : t >= 1 ? B : A.map((p, i) => [mix(p[0], B[i][0], t), mix(p[1], B[i][1], t)]);
const jelly = (P, amt, t, k = 3) => amt < 0.01 ? P : P.map(([x, y]) => { const a = Math.atan2(y, x), r = 1 + 0.03 * amt * sin(a * k + t * TAU); return [x * r, y * r]; });
const body = (P, c, shine = [-13, -18, 11, 6.5]) => {
  if (morph && morph.pts && !lastBody) P = blend(morph.pts, P, morph.e);
  if (!lastBody) lastBody = P;
  gel(closed(P), c, shine);
};
// joined rounded parts, melted together
const cap = (ax, ay, bx, by, r) => (x, y) => { const u = bx - ax, v = by - ay, t = clamp(((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1)); return Math.hypot(x - ax - u * t, y - ay - v * t) - r; };
const box = (cx, cy, w, h, r) => (x, y) => { const u = abs(x - cx) - w + r, v = abs(y - cy) - h + r; return Math.hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - r; };
const disc = (cx, cy, rx, ry = rx) => (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry);
const melt = (parts, k = 4) => {
  const f = (x, y) => parts.map((q) => q(x, y)).reduce((a, b) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; });
  const S = 1.5, L = -48, M = 64, v = Array.from({ length: M + 1 }, (_, j) => Float64Array.from({ length: M + 1 }, (_, i) => f(L + i * S, L + j * S)));
  const next = new Map(), pts = new Map();
  const cut = (i, j, u, w) => { const a = v[j][i], b = v[w][u], t = a / (a - b), key = `${min(i, u)},${min(j, w)},${i === u ? 1 : 0}`; pts.set(key, [L + mix(i, u, t) * S, L + mix(j, w, t) * S]); return key; };
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], inn = q.map(([a, b]) => v[b][a] < 0), ins = [], outs = [];
    for (let e = 0; e < 4; e++) { const A = q[e], B = q[(e + 1) % 4]; if (inn[e] !== inn[(e + 1) % 4]) (inn[e] ? outs : ins).push(cut(A[0], A[1], B[0], B[1])); }
    outs.forEach((o, x) => next.set(o, ins[x]));
  }
  let d = ""; const seen = new Set();
  for (const s of next.keys()) { if (seen.has(s)) continue; const loop = []; let k2 = s; while (k2 && !seen.has(k2)) { seen.add(k2); loop.push(pts.get(k2)); k2 = next.get(k2); } const th = loop.filter((_, i) => i % 2 === 0); if (th.length > 3) d += closed(th); }
  return d;
};
const memo = {}; const once = (k, f) => memo[k] ??= f();

// ── face ──
const eye = (x, y, { o = 1, w = 3.5, h = 6.2, lx = 0, ly = 0, glint = 1 } = {}) => {
  if (o < 0.16) return line(`M${n(x - 4.6)} ${n(y)}Q${n(x)} ${n(y + 2.6)} ${n(x + 4.6)} ${n(y)}`, 3.1);
  put(`<rect x="${n(x - w + lx)}" y="${n(y - h * o + ly)}" width="${n(w * 2)}" height="${n(h * 2 * o)}" rx="${n(min(w, h * o))}" fill="${INK}"/>`);
  if (glint && o > 0.5) oval(x + lx - w * 0.25, y + ly - h * o * 0.45, w * 0.36, w * 0.42, "#fff", 0.92);
};
const eyes = (o = {}) => { const d = o.d ?? 11.5, y = o.y ?? -5; eye(-d, y, o); eye(d, y, o); };
const arcs = (up = 1, y = -5, d = 11.5, w = 5.2) => [-d, d].forEach((x) => line(`M${n(x - w)} ${n(y + 2.4 * up)}Q${n(x)} ${n(y - 5.4 * up)} ${n(x + w)} ${n(y + 2.4 * up)}`, 3.5));
const brows = (tilt, y = -16, d = 11.5) => [-1, 1].forEach((s) => line(`M${n(s * (d - 5))} ${n(y + tilt)}L${n(s * (d + 5))} ${n(y - tilt)}`, 3.2));
const smile = (w = 9, c = 6, y = 8, x = 0) => line(`M${n(x - w)} ${n(y)}Q${n(x)} ${n(y + c * 2)} ${n(x + w)} ${n(y)}`, 3.3);
const grin = (w, h, y = 6, tongue = 1) => { solid(`M${n(-w)} ${n(y)}Q0 ${n(y + 2.2)} ${n(w)} ${n(y)}C${n(w * 1.04)} ${n(y + h * 1.25)} ${n(-w * 1.04)} ${n(y + h * 1.25)} ${n(-w)} ${n(y)}Z`); if (tongue && h > 7) oval(0, y + h * 0.76, w * 0.5, h * 0.17, "#ff6f7f"); };
const wavy = (w, a, y, ph = 0) => { let d = ""; for (let i = 0; i <= 14; i++) { const x = mix(-w, w, i / 14); d += `${i ? "L" : "M"}${n(x)} ${n(y + a * sin(i / 14 * TAU * 1.5 + ph))}`; } line(d, 3.2); };
const cheeks = (o, y = 4, d = 21) => { [-d, d].forEach((x) => oval(x, y, 6, 4.2, "#ff3d6e", 0.34 * o)); };
const shadow = (lift = 0, w = 1) => put(`<ellipse cx="0" cy="38.5" rx="${n(24 * w * (1 - lift * 0.45))}" ry="${n(3.6 * (1 - lift * 0.4))}" fill="#000" opacity="${n(0.24 * (1 - lift * 0.6))}"/>`);
/** stand on the ground: squash keeps the feet where they are */
const stand = (fn, { y = 0, x = 0, r = 0, sx = 1, sy = 1 } = {}) => g(`translate(${n(x)} ${n(y + 33)}) rotate(${n(r)}) scale(${n(sx)} ${n(sy)}) translate(0 -33)`, fn);
// ── small things ──
const TEAR = "M0 -7C3.4 -1.6 5 .6 5 3.2A5 5 0 0 1 -5 3.2C-5 .6 -3.4 -1.6 0 -7Z", LITTLE = closed(HEART.map(([x, y]) => [x / 5, y / 5])), SPARK = "M0 -8Q.9 -.9 8 0Q.9 .9 0 8Q-.9 .9 -8 0Q-.9 -.9 0 -8Z";
const tear = (x, y, s = 1, o = 1, r = 0) => at(x, y, () => gel(TEAR, "sky", [-1.4, 1.2, 1.8, 1.4]), r, s, s, o);
const spark = (x, y, s, c = "#fff", o = 1, r = 0) => at(x, y, () => solid(SPARK, c), r, s, s, o);
const burst = (t, p, r0, r1, count, fn) => { for (let i = 0; i < count; i++) { const a = i / count * TAU + rnd(i) * 0.5, k = 1 - (1 - t) ** 2.4; fn(cos(a) * mix(r0, r1, k) * (0.85 + rnd(i + 9) * 0.3), sin(a) * mix(r0, r1, k), 1 - ss(0.55, 1, t), i, a); } };
const hop = (t, k) => abs(sin(t * PI * k)) * (1 - t) ** 1.1;
const mitt = (x, y, c, r = 0, s = 1) => at(x, y, () => gel(once("mitt", () => closed(blob(2.2, 9).map(([a, b]) => [a * 0.86, b]))), c, [-2.6, -4, 3.2, 2]), r, s);
const HAND = () => once("hand", () => melt([box(0, 15, 14.5, 14, 10), cap(-10.4, 8, -16.5, -14, 4.2), cap(-3.6, 4, -6, -26, 4.5), cap(3.8, 4, 5.4, -26, 4.5), cap(10.6, 8, 15.8, -16, 4.2), cap(-9, 21, -27, 6, 4.8)], 2));

/** A solid piece with soft corners: the same material on its edge. */
const chunk = (d, c, w = 6) => { used.add(c); put(`<path d="${d}" fill="url(#${uid}${c})" stroke="url(#${uid}${c})" stroke-width="${w}" stroke-linejoin="round"/>`); };
const rr = (x, y, w, h, r) => `M${n(x + r)} ${n(y)}H${n(x + w - r)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)}V${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}H${n(x + r)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)}V${n(y + r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Z`;
const ringOf = (cx, cy, r, w) => (x, y) => abs(Math.hypot(x - cx, y - cy) - r) - w;
/** a stroke in the same material */
const tube = (d, c, w) => { used.add(c); put(`<path d="${d}" fill="none" stroke="url(#${uid}${c})" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`); };
const bubbleFill = () => `url(#${uid}b)`;
/** any colour in the same material: lit from the upper left, deeper at the lower edge */
const TINTS = {};
const ch = (h) => { h = h.length === 4 ? "#" + [1, 2, 3].map((i) => h[i] + h[i]).join("") : h; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const toHex = (v) => "#" + v.map((x) => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, "0")).join("");
const tint = (c) => {
  const k = "t" + c.slice(1); if (!/^#[0-9a-f]{3,6}$/.test(c)) return "#9aa3b8";
  if (!TINTS[k]) { const v = ch(c), lum = (v[0] * 0.299 + v[1] * 0.587 + v[2] * 0.114) / 255; if (lum < 0.13) { TINTS[k] = 0; return c; } const a = lum > 0.93 ? [v, v, [214, 219, 236]] : [v.map((x) => mix(x, 255, 0.4)), v, [v[0] * 0.68, v[1] * 0.55, v[2] * 0.72 + 14]]; TINTS[k] = a.map(toHex); }
  if (TINTS[k] === 0) return c; used.add(k); return `url(#${uid}${k})`;
};
const sheen = (d, o = 1) => { used.add("sheen"); put(`<path d="${d}" fill="url(#${uid}she)"${o < 1 ? ` opacity="${o}"` : ""}/><path d="${d}" fill="url(#${uid}shi)"${o < 1 ? ` opacity="${o}"` : ""}/>`); };
const url = (c) => { used.add(c); return `url(#${uid}${c})`; };

const grad = (c) => {
  if (c === "sheen") return `<radialGradient id="${uid}she" cx=".47" cy=".42" r=".62"><stop offset=".74" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".38"/></radialGradient><radialGradient id="${uid}shi" cx=".3" cy=".17" r=".26"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  if (TINTS[c]) { const [a, b, d] = TINTS[c]; return `<radialGradient id="${uid}${c}" cx=".36" cy=".2" r=".95"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`; } const [a, b, d, e] = COLORS[c]; return `<radialGradient id="${uid}${c}" cx=".36" cy=".24" r=".86"><stop offset="0" stop-color="${a}"/><stop offset=".46" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient><radialGradient id="${uid}${c}e" cx=".47" cy=".42" r=".62"><stop offset=".74" stop-color="${e}" stop-opacity="0"/><stop offset="1" stop-color="${e}" stop-opacity=".55"/></radialGradient>`; };
/** Draws one frame: the inside of an <svg viewBox="0 0 100 100">. */
/** tone 1–5: a skin tone for the hands; "hands" also turns the second hand, "one" only the hand of a face */
function render(draw, id, from, tone, mode) {
  skin = tone ? { sand: "tone" + tone, ...(mode === "hands" && { coral: "tone" + tone, sky: "tone" + tone }) } : null;
  out = ""; used = new Set(); uid = id; lastBody = null; morph = from;
  draw();
  const defs = `${[...used].map(grad).join("")}<radialGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity=".82"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${out.includes(`#${id}b)`) ? `<radialGradient id="${id}b"><stop offset=".4" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#dfe6ff" stop-opacity=".6"/></radialGradient>` : ""}`;
  return { svg: `<defs>${defs}</defs><g transform="translate(50 52)">${out}</g>`, pts: lastBody };
}
export { COLORS, TAU, PI, sin, cos, abs, min, max, render, chunk, rr, ringOf, tube, url, bubbleFill, tint, sheen, DROP, FLAME, HAND, HEART, INK, LITTLE, N, PUDDLE, ROUND, SOFT, SPARK, TEAR, arcs, at, blend, blob, body, box, brows, bump, burst, cap, cheeks, clamp, closed, disc, eye, eyes, g, gel, grin, hop, jelly, line, melt, mitt, mix, n, once, oval, polar, put, rnd, shadow, smile, solid, spark, spikes, spring, ss, stand, star5, tear, wavy };
