// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// Hands, hearts and the signs people use most.
import { COLORS, FLAME, HAND, HEART, INK, N, PI, SOFT, SPARK, TAU, abs, at, blob, box, bump, burst, cap, chunk, clamp, closed, cos, disc, eyes, g, gel, hop, line, max, melt, mix, n, once, oval, put, ringOf, rnd, rr, shadow, sin, solid, spark, spring, ss, star5, tube, url } from "./pen.js";
// ── signals ──
export const SIGNS = {
  clap: { ar: "برافو", en: "Clap", c: "coral", dur: 1500, draw(t, p) {
    const c = 1 - abs(sin(t * PI * 4)) * bump(-0.02, 1.02, t), hit = ss(0.86, 1, c) * (t > 0.1 && t < 0.98 ? 1 : 0); shadow();
    [-1, 1].forEach((s) => at(s * mix(25, 10.5, c), 3, () => gel(HAND(), s < 0 ? "coral" : "sand", [-6, 4, 5, 8, 20]), s * mix(26, 9, c), s * -0.82, 0.82));
    hit > 0.02 && [-50, -25, 0, 25, 50].forEach((a) => at(0, -6, () => line(`M0 ${n(-30 - 5 * hit)}V${n(-36 - 10 * hit * p)}`, 3, COLORS.coral[0], hit), a));
  } },
  wave: { ar: "أهلا", en: "Hello", c: "sand", dur: 1500, draw(t, p) {
    const a = sin(t * TAU * 2.5) * bump(0, 1, t) * mix(12, 27, p); shadow(0, 0.7);
    p > 0.4 && t > 0 && t < 1 && [-1, 1].forEach((s) => [0, 1].forEach((i) => line(`M${s * (33 + i * 7)} ${n(-22 - i * 3)}Q${s * (39 + i * 8)} -13 ${s * (37 + i * 8)} -3`, 2.8, COLORS.sand[1], bump(0, 1, t) * (0.9 - i * 0.35))));
    g(`translate(0 26) rotate(${n(a + 8)}) translate(0 -26)`, () => { gel(HAND(), "sand", [-5, 6, 7, 5]); line("M-7 13Q0 17 8 12", 2, COLORS.sand[2], 0.5); });
  } },
  yes: { ar: "تم", en: "Done", c: "mint", dur: 1100, draw(t, p) {
    const e = t === 0 || t === 1 ? 1 : spring(t * 1.4), d = t === 0 ? 1 : ss(0.12, 0.45, t); shadow();
    t > 0.3 && t < 1 && burst((t - 0.3) / 0.7, p, 32, 52, Math.round(mix(6, 14, p)), (x, y, o, i) => oval(x, y, 2.4 * o, 2.4 * o, COLORS.mint[i % 2], o));
    at(0, 0, () => { gel(closed(SOFT), "mint", [-13, -17, 10, 5.5]); put(`<path d="M-13 1.5L-4 10.5L14 -9.5" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="40" stroke-dashoffset="${n(40 * (1 - d))}"/>`); }, 0, mix(0.72, 1, e), mix(0.72, 1, e));
  } },
  no: { ar: "لا", en: "No", c: "red", dur: 900, draw(t, p) {
    const a = sin(t * TAU * 3) * (1 - t) * mix(5, 14, p) * (t < 1 ? 1 : 0); shadow();
    at(a, 0, () => { gel(closed(SOFT), "red", [-13, -17, 10, 5.5]); line("M-10 -10L10 10M10 -10L-10 10", 7, "#fff"); }, a * 0.5);
  } },
  fire: { ar: "نار", en: "Fire", c: "orange", dur: 1400, draw(t, p) {
    const f = (P, a, q) => P.map(([x, y]) => { const v = clamp((34 - y) / 74); return [x + sin(t * TAU * 2 + v * 5 + q) * a * v * v * 7, y - v * v * a * 6 * (0.5 - 0.5 * cos(t * TAU * 3 + q))]; }), a = mix(0.5, 1.5, p); shadow(0, 0.8);
    t > 0 && t < 1 && [0, 1, 2, 3, 4, 5].slice(0, Math.round(2 + 4 * p)).forEach((i) => { const u = (t * 1.3 + i * 0.19) % 1; oval((rnd(i) - 0.5) * 44 + sin(u * 8 + i) * 3, 2 - 48 * u, 2.5 * (1 - u), 2.5 * (1 - u), COLORS.orange[i % 2], bump(0, 1, u)); });
    at(0, 0, () => { gel(closed(f(FLAME, a, 0)), "red", [-15, 10, 5, 9, 14]); at(1, 13, () => gel(closed(f(FLAME, a, 1.5)), "orange"), 0, 0.64); at(0, 22, () => gel(closed(f(FLAME, a, 3)), "sand"), 0, 0.33); }, 0, mix(0.94, 1.06, p));
  } },
  star: { ar: "مميز", en: "Star", c: "sand", dur: 1500, draw(t, p) {
    const e = ss(0, 0.75, t), k = bump(0, 0.75, t); shadow(k * 0.6, 0.8);
    t > 0.1 && t < 1 && burst((t - 0.1) / 0.9, p, 30, 54, Math.round(mix(4, 10, p)), (x, y, o, i) => spark(x, y, 0.35 + 0.5 * o, i % 2 ? "#fff" : COLORS.sand[1], o, t * 90));
    at(0, -k * 9 * p, () => gel(closed(star5()), "sand", [-8, -12, 6, 4]), e * 360, 1 + k * 0.14);
  } },
  rocket: { ar: "انطلاق", en: "Launch", c: "pearl", dur: 1800, draw(t, p) {
    const sh = sin(t * TAU * 16) * bump(0, 0.4, t) * 1.1, go = ss(0.3, 0.62, t) * mix(0.5, 1, p), back = ss(0.66, 1, t), y = go * -92 * (t < 0.66 ? 1 : 0) + (t >= 0.66 ? mix(70, 0, spring(back)) : 0), fl = t > 0 && t < 1 ? 1 : 0.55;
    at(sh, y, () => { [1, 0.55].forEach((s, i) => at(0, 23, () => gel(closed(FLAME.map(([x, v]) => [x * 0.36, -v * 0.5 * (1 + 0.16 * sin(t * 90 + i)) + 11])), i ? "sand" : "orange"), 0, s * fl)); gel("M-10 8Q-22 13 -20 29Q-12 22 -6 22ZM10 8Q22 13 20 29Q12 22 6 22Z", "coral"); gel("M0 -40Q16 -24 14 3Q13 17 9 23H-9Q-13 17 -14 3Q-16 -24 0 -40Z", "pearl", [-6, -18, 3.4, 9, 12]); gel("M0 -40Q9.5 -30.5 12.4 -20Q0 -14.5 -12.4 -20Q-9.5 -30.5 0 -40Z", "coral"); at(0, -4, () => { gel(closed(blob(2, 7.6)), "lapis", [-2, -3, 3, 2]); }); }, 18, 0.96, 0.96, t > 0.58 && t < 0.68 ? 0 : 1);
  } },
  idea: { ar: "فكرة", en: "Idea", c: "sand", dur: 1500, draw(t, p) {
    const on = t === 0 || t === 1 ? 1 : t < 0.12 ? 0 : t < 0.18 ? 1 : t < 0.26 ? 0.1 : 1, e = bump(0.26, 0.6, t); shadow(0, 0.6);
    [-75, -37.5, 0, 37.5, 75].forEach((a) => at(0, -9, () => line(`M0 ${n(-32 - 4 * e)}V${n(-37 - 7 * p - 7 * e)}`, 3.4, COLORS.sand[1], on), a, 1));
    at(0, 0, () => { gel("M-8.5 20H8.5V29Q8.5 35 0 35Q-8.5 35 -8.5 29Z", "stone"); line("M-8 25.5H8", 2, "#9aa3b8", 0.8); gel(once("bulb", () => melt([disc(0, -9, 23.5), box(0, 14, 9.5, 9, 4)], 12)), on > 0.5 ? "sand" : "pearl", [-10, -18, 7, 4.6]); line("M-6.5 -5L-3 1V17M6.5 -5L3 1V17M-6.5 -5L0 -9L6.5 -5", 2.5, on > 0.5 ? "#c1601f" : "#8b93ab"); }, 0, 1 + 0.1 * e * p);
  } },
  coffee: { ar: "قهوة", en: "Coffee", c: "teal", dur: 2600, draw(t, p) {
    shadow(0, 1);
    const k = Math.round(mix(2, 3, p)); for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * 11 - 4; let d = ""; for (let j = 0; j <= 12; j++) { const v = j / 12; d += `${j ? "L" : "M"}${n(x + sin(v * 5 + t * TAU * 2 + i) * 3.2)} ${n(-17 - v * mix(13, 23, p))}`; } line(d, 3.6, "#dfe4f2", 0.55); }
    at(0, 3, () => { put(`<path d="M20 -3Q35 -5 34 7Q33 19 17 18" fill="none" stroke="${url("teal")}" stroke-width="6.5" stroke-linecap="round"/>`); gel("M-28 -10Q-28 -14 -24 -14H18Q22 -14 22 -10V8Q22 31 -3 31Q-28 31 -28 8Z", "teal", [-19, 4, 4, 11, 0]); oval(-3, -11.5, 23, 5.2, "#0c4f63"); oval(-3, -10.6, 20, 3.9, "#7a4324"); oval(-9, -11.6, 7, 1.4, "#c58a5c", 0.8); }, sin(t * TAU) * 3 * p);
  } },
  target: { ar: "هدف", en: "On target", c: "red", dur: 1300, draw(t, p) {
    const f = t === 0 || t === 1 ? 1 : ss(0, 0.28, t), a = t > 0.28 && t < 1 ? sin((t - 0.28) * 60) * (1 - t) ** 2 * mix(5, 12, p) : 0; shadow();
    at(0, 0, () => { [[33, "red"], [24.5, "pearl"], [16, "red"], [7.5, "pearl"]].forEach(([r, c], i) => gel(closed(blob(2.05, r)), c, i ? null : [-14, -20, 9, 4.5])); }, a * 0.25);
    at(mix(62, 0, f), mix(-62, 0, f), () => at(0, 0, () => { line("M0 0L21 -21", 3.6, INK); gel("M19 -19L21 -32L31 -41L32 -32L41 -31L32 -21Z", "lapis"); }, a));
    t > 0.28 && t < 0.9 && burst((t - 0.28) / 0.62, p, 10, 48, Math.round(4 + 6 * p), (x, y, o) => oval(x, y, 2.2 * o, 2.2 * o, "#fff", o));
  } },
  gift: { ar: "هدية", en: "Gift", c: "violet", dur: 1900, draw(t, p) {
    const o = ss(0.18, 0.34, t) * (1 - ss(0.72, 0.9, t)), sh = sin(t * TAU * 10) * bump(0, 0.2, t) * 3; shadow();
    if (o > 0.01) { at(0, mix(4, -30, o), () => gel(closed(star5(13, 0.5)), "sand", [-3, -4, 3, 2]), t * 300, o * mix(0.8, 1.3, p)); burst(clamp((t - 0.2) / 0.6), p, 8, 50, Math.round(4 + 9 * p), (x, y, q, i) => oval(x, -abs(y) - 6, 2.4, 2.4, ["#ff5f92", "#4fd3a5", "#559ffb"][i % 3], q * o)); }
    at(0, 0, () => { gel("M-26 -4H26V27Q26 33 20 33H-20Q-26 33 -26 27Z", "violet", [-16, 7, 5, 9, 0]); gel("M-5.5 -4H5.5V33H-5.5Z", "rose"); at(0, -20 * o, () => { gel("M0 -16Q-10 -33 -19 -25Q-23 -17 0 -14Q23 -17 19 -25Q10 -33 0 -16Z", "rose"); gel("M-26 -15H26Q30 -15 30 -11V-6Q30 -2 26 -2H-26Q-30 -2 -30 -6V-11Q-30 -15 -26 -15Z", "violet", [-18, -10.5, 8, 2, 0]); gel("M-6 -15H6V-2H-6Z", "rose"); }, -14 * o); }, sh);
  } },
  bolt: { ar: "طاقة", en: "Energy", c: "lapis", dur: 1000, draw(t, p) {
    const k = bump(0, 0.35, t), fl = t > 0 && t < 0.4 ? abs(sin(t * 50)) : 0; shadow(0, 0.6);
    t > 0 && t < 0.8 && burst(t / 0.8, p, 26, 52, Math.round(4 + 6 * p), (x, y, o, i) => line(`M${n(x)} ${n(y)}l${n((rnd(i) - 0.5) * 9)} ${n(5)}l${n((rnd(i + 5) - 0.5) * 10)} 4`, 2.5, COLORS.sky[i % 2], o));
    at(0, 0, () => { const d = "M7 -35L-18 4H-3L-8 35L19 -8H3Z"; chunk(d, "lapis", 7); solid("M4 -29L-13 -1Q-4 -9 4 -29Z", "#fff", 0.35); fl && put(`<path d="${d}" fill="#fff" opacity="${n(fl * 0.6 * p)}" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`); }, sin(t * TAU * 4) * 6 * (1 - t) * p, 1 + 0.18 * k);
  } },
  eyes: { ar: "متابع", en: "Watching", c: "pearl", dur: 1900, draw(t, p) {
    const lx = t === 0 || t === 1 ? 4.5 : mix(4.5, -6, ss(0.05, 0.18, t)) + 12 * ss(0.4, 0.52, t) - 1.5 * ss(0.8, 1, t), bl = 1 - bump(0.28, 0.38, t) * 0.95 - bump(0.66, 0.74, t) * 0.95; shadow();
    [-1, 1].forEach((s) => at(s * 18, 0, () => { gel(closed(blob(2.1, 17).map(([x, y]) => [x, y * 1.34])), "pearl", null); oval(lx, 3, 8 + 1.5 * p, (10 + 1.5 * p), INK); oval(lx - 2.4, -1.5, 2.6, 3, "#fff"); }, 0, 1, max(0.08, bl)));
  } },
  bell: { ar: "تنبيه", en: "Alert", c: "orange", dur: 1600, draw(t, p) {
    const a = sin(t * TAU * 4) * (1 - t) * mix(10, 24, p) * (t < 1 ? 1 : 0), l = sin(t * TAU * 4 - 0.9) * (1 - t) * 9 * (t > 0 && t < 1 ? 1 : 0); shadow(0, 0.8);
    t > 0 && t < 0.9 && [-1, 1].forEach((s) => [0, 1].forEach((i) => line(`M${s * (34 + i * 8)} ${-16 - i * 4}Q${s * (40 + i * 9)} -4 ${s * (34 + i * 8)} ${8 + i * 4}`, 2.8, COLORS.orange[1], (1 - t) * ss(0.2 + i * 0.3, 0.5 + i * 0.3, p))));
    g(`translate(0 -30) rotate(${n(a)}) translate(0 30)`, () => { at(l, 25, () => gel(once("clap", () => closed(blob(2, 7.5))), "red", [-2, -1, 2.4, 2])); gel("M0 -37Q5.5 -37 5.5 -31Q21 -25 21 -5Q21 10 28 17Q30 23 23 23H-23Q-30 23 -28 17Q-21 10 -21 -5Q-21 -25 -5.5 -31Q-5.5 -37 0 -37Z", "orange", [-11, -11, 4.5, 10, 12]); });
  } },
};
// ── hands and hearts ──
const thumb = (up, c, k2) => ({ dur: 1100, draw(t, p) {
  const k = t === 0 || t === 1 ? 0 : 1 - spring(t * 1.3), e = bump(0, 0.7, t), y = (v) => v * up; shadow(up > 0 ? e * 0.5 : 0);
  up > 0 && p > 0.5 && t > 0.1 && t < 1 && burst((t - 0.1) / 0.9, p, 30, 54, 8, (x, v, o, i) => spark(x, v, 0.6 * o + 0.2, COLORS[c][i % 2], o));
  at(0, -e * 7 * p * up, () => { gel(once("thumb" + up, () => melt([box(7, y(11), 19, 17.5, 9), cap(-3, y(4), 3, y(-25), 7.6), cap(-7, y(9), -3, y(-4), 7)], 7)), c, up > 0 ? [0, -23, 3, 6, 12] : [-2, -20, 9, 4, 0]); [4, 12, 20].forEach((v) => line(`M14 ${y(v)}H24.5`, 2.3, COLORS[c][2], 0.55)); gel(closed(blob(4.5, 15).map(([x, v]) => [x * 0.5 - 21, v * 1.14 + y(12)])), k2, [-23, y(12) - 11, 2.6, 4, 0]); }, (30 * k * mix(0.5, 1, p) - 8 * e) * up, 1 + 0.16 * e * p);
} });
const palm = [box(0, 15, 14.5, 14, 10)];
const wrap = (x1, y1, x2, y2, key) => gel(once(key, () => melt([cap(x1, y1, x2, y2, 4.8)], 1)), "sand", [x1 + 1, y1 - 2, 4, 1.8, 0]);
const sign = (key, parts, over) => (t, p) => { const a = sin(t * TAU * 2) * bump(0, 1, t) * mix(7, 16, p), k = 1 + 0.12 * bump(0, 0.5, t) * p; shadow(0, 0.7); g(`translate(0 28) rotate(${n(a)}) scale(${n(k)}) translate(0 -28)`, () => { gel(once(key, () => melt(parts, 2)), "sand", [-5, 8, 7, 4]); over?.(); }); };
const point = (r, flip) => ({ dur: 1100, draw(t, p) {
  const k = (t > 0 && t < 1 ? abs(sin(t * PI * 3)) : 0) * mix(4, 12, p), q = r * PI / 180; shadow(0, 0.8);
  at(cos(q) * k * flip, sin(q) * k, () => { gel(once("pt", () => melt([box(-9, 3, 15, 13, 8), cap(0, -4, 29, -4, 5), cap(-8, -4, -1, -15, 4.8)], 2.4)), "sand", [-12, -3, 7, 3.4, 0]); [4, 10].forEach((y) => line(`M-2 ${y}H5`, 2.2, COLORS.sand[2], 0.55)); gel(rr(-37, -8, 13, 23, 5), "lapis", [-33, -3, 2, 4, 0]); }, r, flip, 1);
} });
const lub = (t, p, a = 0.1, b = 0.24) => (bump(0, 0.2, t) + 0.75 * bump(0.24, 0.44, t)) * mix(a, b, p);
const heartOf = (c) => ({ c, dur: 1500, draw(t, p) {
  const be = lub(t, p); shadow(be, 0.7);
  t > 0.05 && t < 0.9 && [0, 0.16].forEach((d) => { const u = clamp((t - 0.05 - d) / 0.65); at(0, 0, () => line(closed(HEART), 2.6 * (1 - u), COLORS[c][1], (1 - u) * 0.7 * ss(0.2, 0.6, p)), 0, 1 + u * 0.75); });
  at(0, 0, () => gel(closed(HEART), c, [-17, -18, 9, 6]), 0, 1 + be);
} });
Object.assign(SIGNS, {
  like: { ar: "عجبني", en: "Like", c: "sky", ...thumb(1, "sky", "lapis") },
  dislike: { ar: "ما عجبنيش", en: "Dislike", c: "coral", ...thumb(-1, "coral", "red") },
  ok: { ar: "مظبوط", en: "OK", c: "sand", dur: 1200, draw: sign("ok", [box(3, 16, 13, 13, 9), ringOf(-9, -3, 8.6, 4.1), cap(2, 2, 2.5, -27, 4.3), cap(8.6, 4, 12.5, -23, 4.2), cap(14, 8, 21, -14, 4)]) },
  peace: { ar: "سلام", en: "Peace", c: "sand", dur: 1300, draw: sign("peace", [...palm, cap(-5, 4, -12, -27, 4.7), cap(4, 4, 10, -28, 4.7)], () => { line("M8 7V14M13 8V14", 2.1, COLORS.sand[2], 0.5); wrap(-10, 15, 5, 11, "pw"); }) },
  hope: { ar: "يا رب", en: "Fingers crossed", c: "sand", dur: 1300, draw: sign("hope", [...palm, cap(6, 4, -5, -27, 4.7)], () => { gel(once("h2", () => melt([cap(-5, 6, 7, -26, 4.7)], 1)), "sand", [3, -18, 1.8, 6, 20]); line("M9 8V14M13.5 9V14", 2.1, COLORS.sand[2], 0.5); wrap(-10, 16, 5, 12, "pw2"); }) },
  callme: { ar: "كلمني", en: "Call me", c: "sand", dur: 1300, draw: sign("callme", [...palm, cap(-9, 10, -27, -9, 5), cap(11, 9, 26, -12, 4.4)], () => line("M-4 4V12M1.4 3.4V12M7 4V12", 2.1, COLORS.sand[2], 0.5)) },
  pointright: { ar: "بص هنا", en: "Point right", c: "sand", ...point(0, 1) },
  pointleft: { ar: "بص هناك", en: "Point left", c: "sand", ...point(0, -1) },
  pointup: { ar: "ملحوظة", en: "Point up", c: "sand", ...point(-90, 1) },
  raise: { ar: "يعيش", en: "Hooray", c: "coral", dur: 1400, draw(t, p) {
    const k = hop(t, 3) * mix(4, 13, p); shadow(k / 16);
    [-1, 1].forEach((s) => at(s * 20, 3 - k, () => gel(HAND(), s < 0 ? "coral" : "sand", [-6, 4, 5, 8, 20]), s * (8 + k * 0.6), s * -0.78, 0.78));
    [-28, 0, 28].forEach((a) => at(0, -4, () => line(`M0 ${n(-33 - k * 0.5)}V${n(-40 - k * 0.7)}`, 3, COLORS.coral[0], t > 0 && t < 1 ? 1 : 0.8), a));
  } },
  dua: { ar: "دعاء", en: "Prayer", c: "sand", dur: 2400, draw(t, p) {
    const b = (1 - cos(t * TAU)) / 2; shadow();
    [-40, -20, 0, 20, 40].forEach((a, i) => at(0, 4, () => line(`M0 ${n(-30 - b * 4)}V${n(-36 - 7 * p - b * 4)}`, 3, COLORS.sand[0], ss(0.1, 0.5, p) * (0.55 + 0.45 * sin(t * TAU * 2 + i))), a));
    [-1, 1].forEach((s) => at(s * 15.5, 9 - b * 4 * p, () => { gel(HAND(), "sand", [-5, 6, 5, 6]); line("M-8 14Q0 20 9 13", 2, COLORS.sand[2], 0.45); }, s * 17, s * 0.76, 0.76));
  } },
  strong: { ar: "قوي", en: "Strong", c: "coral", dur: 1300, draw(t, p) {
    const q = Math.round(8 * (0.3 + (t > 0 && t < 1 ? abs(sin(t * PI * 2)) : 0.2) * mix(0.3, 1, p))) / 8; shadow(0, 1);
    at(0, 0, () => { gel(once("arm" + q, () => melt([disc(-10, -25, 10.5, 9.5), cap(-14, -18, -21, 8, 7.6), cap(-19, 15, 25, 20, 10), disc(3, 9 - 4 * q, 13 + 4 * q, 11 + 6 * q)], 6)), "coral", [1, 0, 7, 4.4, -10]); line("M-8 -27Q-4 -25 -5 -20", 2.2, COLORS.coral[2], 0.5); line(`M-6 ${n(13)}Q-10 8 -8 ${n(4 - 3 * q)}`, 2.2, COLORS.coral[2], 0.4); }, -4 * q * p, 1 + 0.07 * q * p);
    q > 0.7 && [[24, -18, 30], [30, -6, 60], [14, -24, 5]].forEach(([x, y, r]) => at(x, y, () => line("M0 0V-7", 3, COLORS.coral[0]), r));
  } },
  handshake: { ar: "اتفقنا", en: "Deal", c: "mint", dur: 1400, draw(t, p) {
    const y = sin(t * TAU * 2.5) * bump(0, 1, t) * mix(3, 8, p); shadow();
    at(0, y, () => { gel(once("hsR", () => melt([cap(26, 2, 4, 3, 9.5), cap(6, -3, -8, -6, 5)], 4)), "sand", [14, -3, 8, 3, 0]); gel(once("hsL", () => melt([cap(-26, 2, -3, 3, 9.5), cap(-4, 4, 9, 5, 7.4)], 4)), "coral", [-16, -3, 8, 3, 0]); [-1, 5.5, 12].forEach((v, i) => gel(once("hf" + i, () => melt([cap(2 - i, v, 12 - i * 1.6, v - 0.6, 3.5)], 1)), "sand", [8 - i, v - 1.4, 3, 1.3, 0])); gel(once("ht", () => melt([cap(-9, -4, 3, -8.6, 4.3)], 1)), "coral", [-4, -7.6, 3, 1.4, -20]); gel(rr(-42, -11, 14, 27, 5), "lapis", [-38, -5, 2, 4, 0]); gel(rr(28, -11, 14, 27, 5), "mint", [32, -5, 2, 4, 0]); });
    p > 0.5 && t > 0.1 && t < 0.9 && [-24, 0, 24].forEach((a) => at(0, 0, () => line("M0 -19V-26", 3, "#fff", bump(0.1, 0.9, t)), a));
  } },
  hundred: { ar: "مية مية", en: "Hundred", c: "red", dur: 1200, draw(t, p) {
    const k = 1 + 0.22 * bump(0, 0.35, t) * mix(0.5, 1, p), d = t > 0 && t < 1 ? ss(0.25, 0.6, t) : 1; shadow();
    at(0, 0, () => { line("M-29 -14L-22 -19V9", 7.5, COLORS.red[1]); [-5, 18].forEach((x) => put(`<ellipse cx="${x}" cy="-5" rx="7.6" ry="13" fill="none" stroke="${COLORS.red[1]}" stroke-width="7.5"/>`)); [[17, 0], [25, 6]].forEach(([y, c]) => line(`M${-26 + c} ${y + 3}Q${n(mix(-26 + c, 2, d))} ${y - 1} ${n(mix(-26 + c, 29 - c, d))} ${y - 2}`, 4.2, COLORS.red[1])); }, -8, k);
  } },
  heart: { ar: "قلب", en: "Heart", ...heartOf("red") },
  ...Object.fromEntries([["pinkheart", "قلب وردي", "Pink heart", "rose"], ["orangeheart", "قلب برتقالي", "Orange heart", "orange"], ["goldheart", "قلب دهبي", "Yellow heart", "sand"], ["greenheart", "قلب أخضر", "Green heart", "mint"], ["blueheart", "قلب أزرق", "Blue heart", "lapis"], ["skyheart", "قلب سماوي", "Light blue heart", "sky"], ["greyheart", "قلب رمادي", "Grey heart", "stone"], ["brownheart", "قلب بني", "Brown heart", "cocoa"], ["purpleheart", "قلب بنفسجي", "Purple heart", "violet"], ["blackheart", "قلب أسود", "Black heart", "onyx"], ["whiteheart", "قلب أبيض", "White heart", "pearl"]].map(([k, ar, en, c]) => [k, { ar, en, ...heartOf(c) }])),
  broken: { ar: "قلب مكسور", en: "Broken heart", c: "red", dur: 1700, draw(t, p) {
    const z = [[3.5, 16], [-4, 8], [4, 0], [-3, -8], [1.5, -13]], o = t > 0 && t < 1 ? ss(0.15, 0.4, t) * (1 - ss(0.8, 1, t)) : 0, d = mix(2, mix(6, 12, p), o), sh = sin(t * 90) * bump(0, 0.18, t) * 2, half = N / 2; shadow(0, 0.8);
    [1, -1].forEach((s) => at(s * d * 0.5 + sh, o * 3, () => gel(once("bh" + s, () => "M" + [...(s > 0 ? HEART.slice(0, half + 1) : [...HEART.slice(half), HEART[0]]), ...(s > 0 ? z : [...z].reverse())].map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + "Z"), "red", s < 0 ? [-17, -18, 9, 6] : null), s * d * 1.1));
  } },
  twohearts: { ar: "قلبين", en: "Two hearts", c: "rose", dur: 1700, draw(t, p) {
    const a = lub(t, p), b = lub(clamp(t - 0.12) * (t < 1 ? 1 : 0), p); shadow(0, 0.8);
    at(-7, 5, () => gel(closed(HEART), "rose", [-17, -18, 9, 6]), -12, 0.76 * (1 + a)); at(19, -19, () => gel(closed(HEART), "pink", [-17, -18, 9, 6]), 14, 0.46 * (1 + b * 1.4));
  } },
  sparkles: { ar: "لمعة", en: "Sparkles", c: "sand", dur: 1600, draw(t, p) {
    shadow(0, 0.6); [[-5, 4, 3.5, 0], [21, -19, 1.9, 0.25], [-24, -22, 1.5, 0.5]].forEach(([x, y, s, d]) => { const k = t > 0 && t < 1 ? 1 + sin((t + d) * TAU * 2) * 0.24 * bump(0, 1, t) * mix(0.7, 1.4, p) : 1; at(x, y, () => gel(SPARK, "sand", [-0.9, -1.5, 1.3, 2, 0]), t * 90, s * k); });
  } },
  popper: { ar: "هيصة", en: "Party popper", c: "violet", dur: 1700, draw(t, p) {
    const k = bump(0, 0.18, t); shadow(0, 0.8); const cs = ["#ff5f92", "#4fd3a5", "#559ffb", "#f6c982", "#ff7d5c"];
    at(-10, 12, () => { gel("M-22 20Q-25 22 -23 18L-10 -15Q14 -11 15 9Z", "violet", [-9, -1, 3, 10, 22]); line("M-15.5 1Q-6 6 0 13.5M-19 11Q-14 13 -11 17", 3, COLORS.sand[1]); put(`<ellipse cx="2.6" cy="-3" rx="6" ry="17" transform="rotate(-46 2.6 -3)" fill="${COLORS.violet[2]}"/>`); }, -14 * k * p, 1 + 0.1 * k);
    const c = Math.round(mix(9, 22, p)), rest = (u, fade, spin, drop) => { for (let i = 0; i < c; i++) { const a = -PI * (0.06 + 0.42 * rnd(i)), r = mix(8, mix(38, 62, p) * (0.5 + 0.7 * rnd(i + 7)), 1 - (1 - u) ** 2.6); at(-4 + cos(a) * r, 4 + sin(a) * r + drop, () => i % 3 ? put(`<rect x="-3" y="-1.7" width="6" height="3.4" rx="1.2" fill="${cs[i % 5]}"/>`) : oval(0, 0, 2.3, 2.3, cs[(i + 1) % 5]), i * 50 + spin, 1, 1, fade); } };
    if (t <= 0 || t >= 1) rest(0.45, 1, 0, 0); else { rest(t, 1 - ss(0.62, 0.9, t), t * 400, 22 * t * t); rest(0.45, ss(0.84, 1, t), 0, 0); }
  } },
  trophy: { ar: "كسبنا", en: "Trophy", c: "sand", dur: 1500, draw(t, p) {
    const k = bump(0, 0.8, t); shadow(k * 0.5); t > 0.15 && t < 1 && burst((t - 0.15) / 0.85, p, 30, 54, Math.round(4 + 7 * p), (x, y, o, i) => spark(x, y - 6, 0.3 + 0.5 * o, i % 2 ? "#fff" : COLORS.sand[1], o));
    at(0, -k * 8 * p, () => { [-1, 1].forEach((s) => tube(`M${s * 17} -26Q${s * 34} -28 ${s * 30} -12Q${s * 26} 0 ${s * 12} 0`, "sand", 5)); gel("M-19 -34H19Q22 -34 21.6 -30Q21 -4 6 6L5 18H-5L-6 6Q-21 -4 -21.6 -30Q-22 -34 -19 -34Z", "sand", [-11, -20, 3.4, 9, 6]); gel(rr(-16, 17, 32, 15, 5), "violet", [-8, 21, 6, 2.4, 0]); at(0, -17, () => solid(once("ts", () => closed(star5(9, 0.5))), "#fff", 0.9)); }, sin(t * TAU * 2) * 7 * k * p);
  } },
});
