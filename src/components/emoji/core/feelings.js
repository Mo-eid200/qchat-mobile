// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// The feelings. t runs from 0 to 1 and ends where it began; p is the strength, from 0 to 1.
import { COLORS, DROP, HAND, HEART, INK, LITTLE, PI, PUDDLE, ROUND, SOFT, TAU, abs, arcs, at, blend, blob, body, box, brows, bubbleFill, bump, burst, cap, cheeks, clamp, closed, cos, disc, eye, eyes, g, gel, grin, hop, jelly, line, max, melt, min, mitt, mix, n, once, oval, put, rnd, rr, shadow, sin, smile, solid, spark, spikes, spring, ss, stand, star5, tear, url, wavy } from "./pen.js";
// ── feelings ── t runs 0→1 and ends where it began; p is the strength
export const FEELINGS = {
  joy: { ar: "فرحان", en: "Joy", c: "coral", say: ["Smiling", "Happy", "Overjoyed"], dur: 1500, draw(t, p) {
    const h = hop(t, 3) * mix(7, 24, p), q = (1 - h / 24) * bump(0, 1, t) * 0.1 * p; shadow(h / 30);
    stand(() => { body(ROUND, "coral"); cheeks(0.5 + p); p > 0.62 ? arcs(1) : eyes({ o: 1 - 0.3 * p }); p < 0.3 ? smile(8 + p * 10, 5) : grin(9 + 5 * p, 6 + 9 * p, 5); }, { y: -h, sx: 1 + q, sy: 1 - q, r: sin(t * TAU * 1.5) * (1 - t) * 7 * p });
  } },
  laugh: { ar: "بيضحك", en: "Laugh", c: "orange", say: ["Giggling", "Laughing", "Dying of laughter"], dur: 1700, draw(t, p) {
    const k = bump(0, 1, t), sh = sin(t * TAU * 7) * k; shadow(0, 1 + 0.1 * k);
    stand(() => { body(jelly(ROUND, p * k * 1.6, t * 4), "orange"); cheeks(0.5 + 0.6 * p);
      p > 0.45 ? [-1, 1].forEach((s) => line(`M${s * 16.5} -10L${s * 7.5} -5.5L${s * 16.5} -1`, 3.5)) : arcs(1);
      grin(11 + 4 * p, 8 + 9 * p + 2 * sh * p, 4);
      if (p > 0.55) [-1, 1].forEach((s) => { const u = (t * 2 + (s > 0 ? 0.5 : 0)) % 1, o = ss(0.55, 0.7, p); t > 0 && t < 1 ? tear(s * (22 + 19 * u), -5 - 15 * u * (1 - u) * 3 + 20 * u * u, 0.9, o * (1 - u), s * (-60 + 50 * u)) : tear(s * 23, 1, 0.85, o, s * -18); });
    }, { r: -11 * p * k + sh * 3 * p, y: -abs(sh) * 4 * p, sy: 1 + sh * 0.03 });
  } },
  love: { ar: "بيحب", en: "Love", c: "rose", say: ["Fond", "In love", "Head over heels"], dur: 1900, draw(t, p) {
    const be = (bump(0, 0.22, t) + 0.7 * bump(0.26, 0.5, t) + 0.5 * bump(0.6, 0.85, t)) * mix(0.06, 0.15, p), m = ss(0.5, 0.95, p); shadow(be * 2, 1 - m * 0.35);
    at(0, 0, () => { body(blend(ROUND, HEART, m), "rose", [mix(-13, -16, m), mix(-18, -17, m), 10, 6]); cheeks(0.7, 5, 20 - 2 * m);
      [-1, 1].forEach((s) => at(s * 11.5, -5 - 1 * m, () => { solid(LITTLE, p > 0.25 ? "#fff" : INK); }, 0, mix(0.72, 1.08, p) * (1 + be * 2)));
      grin(8 + 2 * p, 5 + 5 * p, 6 - m, 1); }, 0, 1 + be);
    const k = Math.round(mix(1, 7, p)); if (t > 0 && t < 1) for (let i = 0; i < k; i++) { const u = clamp(t * 1.5 - i / k * 0.5); if (u > 0 && u < 1) at((rnd(i + 3) - 0.5) * 66 + sin(u * 7 + i) * 4, mix(-12, -62, u), () => gel(LITTLE, i % 2 ? "rose" : "pink"), sin(u * 6 + i) * 16, mix(0.6, 1.3, rnd(i)) * bump(-0.2, 1, u)); }
  } },
  wink: { ar: "بيغمز", en: "Wink", c: "violet", say: ["Winking", "Joking", "Cheeky"], dur: 1100, draw(t, p) {
    const k = 1 - bump(0.06, 0.42, t), lean = bump(0.24, 1, t); shadow();
    stand(() => { body(ROUND, "violet"); cheeks(0.5 * p + 0.2); eye(-11.5, -5); k > 0.35 ? line("M6.3 -4.4Q11.5 -9.4 16.9 -4.4", 3.5) : eye(11.5, -5, { o: 1 - k });
      const q = ss(0.5, 0.8, p); q > 0 && at(3.5, 12.5, () => { solid("M-5 -2L5 -2L4.6 5Q0 11 -4.6 5Z", "#ff6f86"); line("M0 -1L0 4", 1.2, "#c93461"); }, -6, q); line("M-9 8Q0 17 10.5 6", 3.3); }, { r: 9 * lean, sx: 1 + 0.03 * lean });
    if (t > 0.1 && t < 1) { const u = ss(0.12, 0.8, t); spark(27 + 8 * u, -22 - 9 * u, bump(0, 1, u) * mix(0.8, 1.5, p), "#fff", 1, u * 90); p > 0.5 && spark(38 + 4 * u, -8 - 5 * u, bump(0.1, 1, u) * 0.7, COLORS.violet[0], 1, -u * 90); }
  } },
  calm: { ar: "رايق", en: "Calm", c: "mint", say: ["Calm", "Peaceful", "In another world"], dur: 3200, draw(t, p) {
    const b = (1 - cos(t * TAU)) / 2, f = ss(0.45, 1, p), y = -f * 9 - b * f * 6; shadow(f * 0.7 + b * 0.2);
    if (t > 0 && t < 1 && p > 0.3) [0, 0.33].forEach((d) => { const u = clamp(t * 1.5 - d); put(`<circle cx="0" cy="${n(y)}" r="${n(33 + 24 * u)}" fill="none" stroke="${COLORS.mint[1]}" stroke-width="${n(2.4 * (1 - u))}" opacity="${n((1 - u) * 0.6)}"/>`); });
    stand(() => { body(ROUND, "mint"); arcs(-0.85, -3); smile(6 + 2 * p, 4, 8); cheeks(0.35); }, { y, sx: 1 + b * 0.05, sy: 1 + b * 0.045 });
  } },
  cool: { ar: "واثق", en: "Cool", c: "stone", say: ["Fine", "Confident", "Owning it"], dur: 1600, draw(t, p) {
    const d = t === 0 || t === 1 ? 1 : spring(clamp(t * 1.9)), gl = clamp((t - 0.5) / 0.4); shadow();
    stand(() => { body(SOFT.map(([x, y]) => [x * 1.06, y * 1.04]), "stone", [-14, -19, 11, 5]); d < 0.9 && eyes(); line(`M-5 11.5Q3 ${n(14 + p * 5)} ${n(10 + 2 * p)} ${n(9 - 2 * p)}`, 3.3);
      at(0, mix(-44, -5, d), () => { solid("M-26 -6.5H26V-3Q24 8.5 13.5 8.5Q4.5 8.5 2.6 -1.4H-2.6Q-4.5 8.5 -13.5 8.5Q-24 8.5 -26 -3Z", "#0a0812"); solid("M-22.5 -3.6H-15L-20 3.6Q-22.4 .8 -22.5 -3.6Z", "#fff", 0.2); solid("M6.5 -3.6H14L9 3.4Q6.6 .8 6.5 -3.6Z", "#fff", 0.2); }, (1 - d) * 14, mix(0.94, 1.06, p)); }, { r: -5 * p * bump(0.35, 1, t), y: -2 * bump(0.5, 0.9, t) });
    if (gl > 0 && gl < 1) spark(20, -10, bump(0, 1, gl) * mix(0.8, 2, p), "#fff", 1, gl * 120);
  } },
  shy: { ar: "مكسوف", en: "Shy", c: "pink", say: ["A bit shy", "Shy", "Hiding"], dur: 1800, draw(t, p) {
    const k = bump(0, 1, t), m = ss(0.55, 0.9, p); shadow(0, 1 - 0.1 * p);
    stand(() => { body(ROUND, "pink"); cheeks(1 + p, 5); eyes({ o: 0.9 - m * 0.9, lx: -3.4 - k * 1.5, ly: 2.5, h: 5.4 }); wavy(5.5, 1.3, 10, k * 3);
      if (m > 0) [-1, 1].forEach((s) => mitt(s * mix(26, 11.5, m), mix(24, -2.5, m) + k * sin(t * TAU * 3) * 0.9, "rose", s * 16, 1.15 * m + 0.01)); }, { r: -7 * p - 5 * k * p, sx: 1 - 0.08 * p * (0.4 + k), sy: 1 - 0.07 * p * (0.4 + k) });
  } },
  surprise: { ar: "متفاجئ", en: "Surprise", c: "lilac", say: ["Oh?", "Surprised", "Shocked"], dur: 1300, draw(t, p) {
    const k = t === 0 || t === 1 ? 0 : spring(t * 1.6) * (1 - ss(0.72, 1, t)), y = -mix(5, 20, p) * bump(0.04, 0.52, t), w = mix(6.2, 9.4, p); shadow(-y / 24);
    if (t > 0.05 && t < 0.8 && p > 0.3) for (let i = 0; i < 9; i++) { const a = -PI * (i + 0.5) / 9, u = (t - 0.05) / 0.75, r0 = 40 + 12 * u, r1 = r0 + 8 * p * (1 - u); line(`M${n(cos(a) * r0)} ${n(sin(a) * r0 + y)}L${n(cos(a) * r1)} ${n(sin(a) * r1 + y)}`, 2.8, COLORS.lilac[1], 1 - u); }
    stand(() => { body(ROUND, "lilac"); [-1, 1].forEach((s) => { oval(s * 12.5, -7, w, w * 1.08, "#fff"); oval(s * 12.5, -7, 3.6 - p * 0.9, 3.9 - p * 0.9); }); oval(0, 13, 3.6 + 2.6 * p, 4.2 + 5.4 * p); p > 0.5 && oval(0, 17.6, 3, 2, "#ff6f86"); [-1, 1].forEach((s) => line(`M${s * 8} ${n(-20 - 3 * p - k * 2)}Q${s * 13} ${n(-24 - 3 * p - k * 2)} ${s * 18} ${n(-20 - 2 * p - k * 2)}`, 2.9)); }, { y, sx: 1 - 0.13 * k * p, sy: 1 + 0.17 * k * p });
  } },
  think: { ar: "بيفكر", en: "Thinking", c: "lapis", say: ["One moment", "Thinking", "Deep in thought"], dur: 2600, draw(t, p) {
    const a = sin(t * TAU); shadow();
    const orb = (front) => { for (let i = 0; i < 3; i++) { const q = t * TAU * 2 + i * TAU / 3 + 0.52, z = sin(q); if ((z > 0) === front) at(cos(q) * 45, -14 + z * 10, () => gel(once("dot", () => closed(blob(2, 4.4))), ["sky", "violet", "teal"][i], [-1.3, -1.5, 1.6, 1.2]), 0, (1 + z * 0.3) * ss(0.35, 0.65, p) + 0.001); } };
    p > 0.36 && orb(false);
    stand(() => { body(ROUND, "lapis"); eyes({ lx: 3.2 + a * 1.6, ly: -3.4, h: 5.6 }); line("M-17 -15.5L-7 -14.5", 3); line(`M6.5 ${n(-18 - 3 * p)}Q12 ${n(-23 - 3 * p)} 17.5 ${n(-18.5 - 2 * p)}`, 3); line(`M-5 11.5Q2 ${n(9.5 - p * 2)} 8 ${n(11 + a)}`, 3.3); mitt(-9, 25 + a * 0.8, "lapis", 24, 0.98); }, { r: 4 * a + 3 });
    p > 0.36 && orb(true);
  } },
  confused: { ar: "محتار", en: "Confused", c: "teal", say: ["Unsure", "Confused", "Head spinning"], dur: 2000, draw(t, p) {
    const k = bump(0, 1, t), a = sin(t * TAU * 1.5) * k, m = ss(0.66, 0.84, p); shadow();
    stand(() => { const T = ROUND.map(([x, y]) => { const q = (-y / 33) * 0.16 * p * (1 + a); return [x * cos(q) - y * sin(q), x * sin(q) + y * cos(q)]; }); body(T, "teal");
      if (m > 0.5) [-1, 1].forEach((s) => { let d = ""; for (let i = 0; i <= 26; i++) { const q = i / 26 * TAU * 2.1 + t * TAU * 2 * s, r = 0.6 + i / 26 * 7.4; d += `${i ? "L" : "M"}${n(s * 12 + cos(q) * r)} ${n(-6 + sin(q) * r)}`; } line(d, 2.5); });
      else { eye(-11.5, -4, { h: 4.2, w: 3.2 }); eye(12, -6, { h: 7.4, w: 4.2 }); line("M-17 -12L-7 -14.5", 3); line("M7 -19Q12.5 -23 18 -18", 3); }
      wavy(8 + 2 * p, 1.4 + 1.5 * p, 12, t * TAU * 2); }, { r: 8 * p + a * 7 });
    const q = p > 0.25 ? 1 : 0; q && at(33, -33 - 5 * k, () => { line("M-5 -6Q-4.4 -12 1 -12Q7 -12 7 -6.6Q7 -2.4 1.2 -.4V3.4", 4.2, COLORS.teal[1]); oval(1.2, 10, 2.6, 2.6, COLORS.teal[1]); }, 14 + a * 16, mix(0.6, 1, p));
  } },
  worry: { ar: "قلقان", en: "Worried", c: "sand", say: ["Uneasy", "Worried", "Terrified"], dur: 1700, draw(t, p) {
    const k = bump(0, 1, t), sh = sin(t * TAU * 13) * k * p * 1.7; shadow(0, 1 - 0.06 * p);
    at(sh, 0, () => stand(() => { body(jelly(ROUND, k * p, t * 6, 5), "sand"); [-1, 1].forEach((s) => { const w = 5.6 + 3 * p; oval(s * 11.5, -4, w, w * 1.05, "#fff"); oval(s * 11.5 + sin(t * TAU * 2) * 2 * k, -3.4, 3.1 - p, 3.5 - p); line(`M${s * 6} ${n(-17 - 2 * p)}L${s * 17} ${n(-13.5)}`, 3); });
      p > 0.6 ? (solid("M-10.5 9.5Q0 6.5 10.5 9.5Q12 18 0 17.6Q-12 18 -10.5 9.5Z"), solid("M-8.4 10.6Q0 8.4 8.4 10.6L8 13Q0 12 -8 13Z", "#fff")) : wavy(7.5, 1.7, 12, t * TAU * 3);
      const u = t > 0 && t < 1 ? t : 0.12; tear(25, mix(-20, 8, ss(0, 1, u)), 0.95, 1 - ss(0.75, 1, u) * (t < 1 ? 1 : 0), 6); }, { sx: 1 - 0.05 * p, sy: 1 + 0.02 * p }));
  } },
  sad: { ar: "زعلان", en: "Sad", c: "sky", say: ["Down", "Sad", "Melting with sadness"], dur: 2600, draw(t, p) {
    const m = ss(0.66, 1, p), k = bump(0, 1, t), fy = m * 13; shadow(0, 1 + m * 0.75);
    stand(() => { body(jelly(blend(blend(ROUND, DROP, clamp(p * 1.7)), PUDDLE, m * 0.92), 0.5 * k, t), "sky", [mix(-10, -15, m), mix(-17, 2, m), 9, mix(6, 3, m)]);
      g(`translate(0 ${n(fy + 2)}) scale(${n(1 - m * 0.12)})`, () => { const o = 0.95 - 0.2 * k; eyes({ o, h: 5.8, w: 3.9, ly: 1.5 }); brows(-3, -13 + m * 3); line(`M${n(-7 - p)} ${n(14 - m * 2)}Q0 ${n(8 - p * 2)} ${n(7 + p)} ${n(14 - m * 2)}`, 3.3);
        if (p > 0.25) [-1, 1].forEach((s) => { if (s > 0 && p < 0.55) return; const u = t > 0 && t < 1 ? (t * 1.6 + (s > 0 ? 0.45 : 0)) % 1 : 0.25; tear(s * (13 + 3 * u), mix(5, 27 - m * 10, u * u), 0.9 * ss(0, 0.2, u), 1 - ss(0.8, 1, u)); }); }); }, { sy: 1 - 0.035 * k, r: -2 * sin(t * TAU) });
  } },
  angry: { ar: "متعصب", en: "Angry", c: "red", say: ["Annoyed", "Angry", "About to explode"], dur: 1500, draw(t, p) {
    const k = bump(0, 1, t), sh = sin(t * TAU * 11) * k * mix(0.6, 2.6, p), q = ss(0.3, 1, p); shadow(0, 1.05);
    if (t > 0 && t < 1 && p > 0.45) [-1, 1].forEach((s) => [0, 0.3, 0.6].forEach((d, i) => { const u = clamp(t * 1.6 - d); if (u > 0 && u < 1) at(s * mix(27, 54, u), mix(-20, -44, u), () => gel(once("puff", () => closed(blob(2, 6))), "pearl"), 0, mix(0.5, 1.5, u), mix(0.5, 1.5, u), 0.9 * (1 - u)); }));
    at(sh, 0, () => stand(() => { body(blend(ROUND, spikes(mix(3, 8.5, p) * (1 + 0.25 * k), 11, t), q), "red"); eyes({ h: 5, w: 3.8, o: 0.95, y: -3 }); line(`M-20 ${n(-15 - p * 2)}L-6 -9`, 4.2); line(`M20 ${n(-15 - p * 2)}L6 -9`, 4.2);
      p > 0.6 ? (solid("M-12 9Q0 5 12 9Q14 19 0 19Q-14 19 -12 9Z"), solid("M-9.8 10.2Q0 7.4 9.8 10.2L9.4 13.2Q0 11.6 -9.4 13.2Z", "#fff")) : line("M-8 13.5Q0 8 8 13.5", 3.4); }, { sx: 1 + 0.1 * k * p, sy: 1 + 0.05 * k * p }));
  } },
  sleepy: { ar: "نعسان", en: "Sleepy", c: "night", say: ["Tired", "Sleepy", "Fast asleep"], dur: 3200, draw(t, p) {
    const b = (1 - cos(t * TAU)) / 2; shadow(0, 1 + 0.12 * p);
    stand(() => { body(ROUND, "night"); p < 0.3 ? [-11.5, 11.5].forEach((x) => { eye(x, -3, { o: 0.5, glint: 0 }); line(`M${x - 5} -6.4H${x + 5}`, 2.8); }) : arcs(-0.8, -3); oval(1, 11, 3 + b * 1.6, 2.4 + b * 2.6 * p);
      if (p > 0.55) at(9, 10, () => put(`<circle cx="7" cy="-3" r="8" fill="${bubbleFill()}" stroke="#dfe6ff" stroke-width="1" stroke-opacity=".7"/>`), 0, mix(0.25, 1.25, b) * ss(0.55, 0.75, p)); }, { sx: 1 + 0.05 * p + b * 0.03, sy: 1 - 0.09 * p + b * 0.05, r: 5 * p });
    for (let i = 0; i < (p > 0.6 ? 3 : p > 0.28 ? 2 : 1); i++) { const u = t > 0 && t < 1 ? (t + i * 0.33) % 1 : 0.3 + i * 0.25; at(20 + 28 * u + sin(u * 6) * 2, -19 - 40 * u, () => line("M-4 -5H4L-4 5H4", 3, COLORS.night[0]), -8 + 16 * u, 0.55 + u * 0.75, 0.55 + u * 0.75, bump(0, 1, u)); }
  } },
  grateful: { ar: "ممتن", en: "Grateful", c: "mint", c2: 1, say: ["Thanks", "Grateful", "Thanks from the heart"], dur: 1900, draw(t, p) {
    const k = ss(0, 0.3, t) * (1 - ss(0.6, 0.95, t)); shadow();
    if (p > 0.4) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + sin(t * TAU) * 0.2, r = 41 + 3 * sin(t * TAU * 2 + i * 2); line(`M${n(cos(a) * r)} ${n(sin(a) * r)}L${n(cos(a) * (r + 7 * p))} ${n(sin(a) * (r + 7 * p))}`, 2.8, COLORS.sand[1], ss(0.4, 0.7, p) * (t > 0 && t < 1 ? 1 : 0.75)); }
    stand(() => { body(ROUND, "orange"); cheeks(0.8); arcs(1, -6); smile(7 + p * 2, 4.5, 4.5); at(0, 25 - k * 4, () => { [-1, 1].forEach((s) => at(s * 4.7, 0, () => gel(once("palm", () => melt([cap(1.2, -9, 0, 6, 4.9), cap(0, 6, -2.4, 9, 6)], 5)), "sand", [-1, -6, 2, 5, 0]), s * 5, -s, 1)); }); }, { sy: 1 - 0.14 * k * mix(0.5, 1, p), sx: 1 + 0.06 * k, y: k });
  } },
  party: { ar: "بيحتفل", en: "Party", c: "violet", say: ["Congrats", "Celebrating", "Big night"], dur: 1900, draw(t, p) {
    const h = hop(t, 2) * mix(6, 20, p); shadow(h / 26);
    if (t > 0 && t < 1) burst(t, p, 22, mix(44, 66, p), Math.round(mix(8, 26, p)), (x, y, o, i) => at(x, y + 26 * t * t - h * 0.3, () => i % 3 ? put(`<rect x="-3.2" y="-1.8" width="6.4" height="3.6" rx="1.2" fill="${["#ff7d5c", "#4fd3a5", "#559ffb", "#ff5f92", "#f6c982"][i % 5]}"/>`) : oval(0, 0, 2.5, 2.5, ["#4fd3a5", "#ff5f92", "#fff"][i % 3 + (i % 2)]), i * 50 + t * 540, 1, cos(t * 16 + i), o));
    stand(() => { at(5, -30, () => { gel("M0 -25Q2.4 -25 3.4 -22L12.5 1Q0 7.5 -12.5 1L-3.4 -22Q-2.4 -25 0 -25Z", "teal", [-3, -10, 2.4, 7, 14]); line("M-7.6 -11Q0 -7 5.6 -15.5", 2.6, "#fff", 0.85); line("M-11 -2.4Q1 2.8 9.4 -6.4", 2.6, "#fff", 0.85); at(0, -25, () => gel(once("pom", () => closed(blob(2, 5))), "rose", [-1.4, -1.6, 2, 1.4])); }, 12 + sin(t * TAU * 2) * 5); body(ROUND, "violet", [-16, -15, 8, 6]); cheeks(0.7); p > 0.5 ? arcs(1) : eyes(); grin(10 + 3 * p, 8 + 6 * p, 5); }, { y: -h + 4, r: sin(t * TAU * 2) * 9 * p * (1 - t) });
  } },
};
// ── more faces ──
const plain = (c) => body(ROUND, c);
const halfEyes = (o = 0.55, lx = 0, y = -4) => [-11.5, 11.5].forEach((x) => { eye(x, y + 1, { o, glint: 0, lx }); line(`M${x - 5.6} ${n(y - 5.2 * o)}H${x + 5.6}`, 3); });
const whites = (r, px, py, pr, y = -5, d = 12) => [-1, 1].forEach((s) => { oval(s * d, y, r, r * 1.06, "#fff"); oval(s * d + px, y + py, pr, pr * 1.08); });
Object.assign(FEELINGS, {
  neutral: { ar: "عادي", en: "Neutral", c: "sand", say: ["Okay", "No comment", "Blank"], dur: 1800, draw(t, p) {
    const b = 1 - bump(0.25, 0.36, t) - bump(0.5, 0.6, t); shadow();
    stand(() => { plain("sand"); p > 0.7 ? [-11.5, 11.5].forEach((x) => line(`M${x - 5} -5H${x + 5}`, 3.4)) : eyes({ o: max(0.1, b) * (1 - 0.3 * p) }); line(`M-8 11H${n(8 + sin(t * TAU) * 1.5)}`, 3.4); }, { sy: 1 - 0.02 * bump(0, 1, t) });
  } },
  smirk: { ar: "خبيث", en: "Smirk", c: "orange", say: ["Half a smile", "Smirking", "Knows everything"], dur: 1500, draw(t, p) {
    const k = bump(0, 1, t); shadow();
    stand(() => { plain("orange"); halfEyes(0.58, 3 + k * 1.4); line(`M6.5 ${n(-14 - 5 * p - k * 3)}Q12 ${n(-19 - 5 * p - k * 3)} 18 ${n(-15 - 3 * p - k * 3)}`, 3); line(`M-7 11Q3 ${n(13 + p * 3)} ${n(11 + 2 * p)} ${n(6 - 3 * p)}`, 3.4); cheeks(0.3 * p); }, { r: 5 * p + 4 * k });
  } },
  kiss: { ar: "بوسة", en: "Kiss", c: "rose", say: ["A kiss", "A big kiss", "Many kisses"], dur: 1500, draw(t, p) {
    const k = bump(0, 0.4, t), c = Math.round(mix(1, 4, p)); shadow();
    stand(() => { plain("rose"); cheeks(0.9); eye(-11.5, -5); line("M6.3 -4.4Q11.5 -9.4 16.9 -4.4", 3.5); line(`M-1 ${n(6.5)}Q${n(6 + k * 2)} 7.5 1.4 10.6Q${n(6 + k * 2)} 13.5 -1 14.8`, 3.2); }, { r: 6 * k, sx: 1 + 0.05 * k, sy: 1 + 0.05 * k });
    for (let i = 0; i < c; i++) { const u = t > 0 && t < 1 ? clamp((t - 0.16 - i * 0.12) / 0.62) : i === 0 ? 0.2 : 0; if (u > 0 && u < 1) at(mix(8, 40 + 8 * rnd(i), u), mix(8, -38 + 12 * rnd(i + 2), u) + sin(u * 7 + i) * 3, () => gel(LITTLE, i % 2 ? "coral" : "red"), sin(u * 7) * 14, mix(0.7, 1.7, min(1, u * 1.6)), undefined, 1 - ss(0.72, 1, u)); }
  } },
  yum: { ar: "لذيذ", en: "Yum", c: "coral", say: ["Tasty", "Delicious", "One more, please"], dur: 1400, draw(t, p) {
    const a = t > 0 && t < 1 ? cos(t * TAU * 2) : 1, h = hop(t, 2) * 5 * p; shadow();
    stand(() => { plain("coral"); cheeks(0.7); arcs(1); at(6.5 * a, 11.5 - abs(a) * 1.6, () => { solid("M-4.6 -2L4.6 -2L4.3 4Q0 9 -4.3 4Z", "#ff5f7f"); }, -18 * a, 0.9 + 0.35 * p); line("M-10.5 7.5Q0 17 10.5 7.5", 3.4); }, { y: -h, r: -4 * a * p });
  } },
  starry: { ar: "منبهر", en: "Star-struck", c: "violet", say: ["Nice", "Amazed", "Wow"], dur: 1500, draw(t, p) {
    const k = bump(0, 1, t), b = 1 + 0.16 * sin(t * TAU * 3) * k; shadow(k * 0.3);
    stand(() => { plain("violet"); cheeks(0.6); [-12, 12].forEach((x) => at(x, -5, () => gel(once("st", () => closed(star5(10, 0.5))), "sand", [-2, -3, 2.4, 1.8]), (t < 1 ? t : 0) * 72 * (x < 0 ? -1 : 1), mix(0.72, 1.02, p) * b)); grin(10 + 3 * p, 7 + 8 * p, 5.5); }, { y: -5 * k * p, sx: 1 + 0.03 * k, sy: 1 + 0.03 * k });
    t > 0.05 && t < 1 && burst((t - 0.05) / 0.95, p, 34, 54, Math.round(3 + 6 * p), (x, y, o, i) => spark(x, y, 0.3 + 0.5 * o, i % 2 ? "#fff" : COLORS.sand[1], o));
  } },
  hug: { ar: "حضن", en: "Hug", c: "orange", say: ["A hug", "A big hug", "A hug from the heart"], dur: 1700, draw(t, p) {
    const k = ss(0, 0.35, t) * (1 - ss(0.7, 1, t)); shadow();
    stand(() => { plain("orange"); cheeks(0.9); arcs(1); grin(8 + 2 * p, 5 + 4 * p, 5); [-1, 1].forEach((s) => at(s * mix(31, 15, k), mix(4, 15, k), () => gel(once("palm2", () => melt([cap(0, -4, 0, 6, 7.4), cap(-5.4, 3, -8.6, -3.6, 3.3)], 3)), "sand", [-1, -5, 3, 4, 0]), s * mix(34, -34, k), s, 1)); }, { sx: 1 + 0.05 * k * p, sy: 1 - 0.03 * k * p });
    p > 0.6 && t > 0.3 && t < 0.95 && at(0, mix(-36, -52, (t - 0.3) / 0.65), () => gel(LITTLE, "rose"), 0, 1.5 * bump(0.3, 0.95, t));
  } },
  angel: { ar: "ملاك", en: "Angel", c: "sky", say: ["Innocent", "Angel", "Up to the sky"], dur: 2600, draw(t, p) {
    const b = (1 - cos(t * TAU)) / 2, y = -5 * p - b * 6 * p; shadow(0.3 * p + b * 0.3); const w = sin(t * TAU * 3) * 10 * bump(0, 1, t);
    at(0, y, () => { p > 0.55 && [-1, 1].forEach((s) => at(s * 29, -2, () => gel("M0 6Q-4 -16 20 -20Q19 -11 14 -8Q17 -5 12 -1Q13 3 7 4Q5 8 0 6Z", "pearl"), s * (w - 6), s, 1)); plain("sky"); arcs(1); smile(8, 5, 6); cheeks(0.6); at(0, -39 - b * 2, () => put(`<ellipse cx="0" cy="0" rx="17" ry="5.4" fill="none" stroke="${url("sand")}" stroke-width="4.4"/>`), sin(t * TAU) * 5); });
  } },
  eyeroll: { ar: "زهقان", en: "Eye roll", c: "teal", say: ["Really?", "Rolling eyes", "Unbelievable"], dur: 1500, draw(t, p) {
    const q = t > 0 && t < 1 ? PI * (1.15 - 1.3 * ss(0.05, 0.7, t)) : PI * 0.42, r = 3.6; shadow();
    stand(() => { plain("teal"); whites(7.4, cos(q) * r, -abs(sin(q)) * r, 3.2); [-1, 1].forEach((s) => line(`M${s * 5 + s * 1} -14.5H${s * 19}`, 3)); line(`M-7 ${n(12 - p)}Q2 ${n(10 - 2 * p)} 9 ${n(12 + p * 1.5)}`, 3.4); }, { r: mix(-6, 6, ss(0.1, 0.7, t)) * p * bump(0, 1, t) });
  } },
  sick: { ar: "تعبان صحيا", en: "Sick", c: "moss", say: ["Not great", "Sick", "Burning up"], dur: 2200, draw(t, p) {
    const k = bump(0, 1, t), a = sin(t * TAU) * k; shadow();
    stand(() => { body(jelly(ROUND, k * 1.1 * p, t * 2, 4), "moss"); cheeks(0.6 + 0.5 * p); halfEyes(0.42, 0, -3); brows(-2.4, -14); wavy(6.5, 1.1, 11, t * TAU); at(4, 11, () => { line("M0 0L19 7", 6, "#fff"); line("M2 .8L" + `${n(mix(6, 15, p))} ${n(mix(2.2, 5.6, p))}`, 2.4, "#ef3a4b"); oval(21, 7.6, 4, 4, "#ef3a4b"); }, a * 5); }, { r: a * 5 * p });
  } },
  mask: { ar: "كمامة", en: "Mask", c: "sand", say: ["Careful", "Wearing a mask", "Keep away"], dur: 1700, draw(t, p) {
    const k = bump(0, 1, t), c = sin(t * TAU * 3) * k; shadow();
    stand(() => { plain("sand"); eyes({ o: 1 - 0.25 * p, y: -8 }); line("M-31 -3L-18 2M31 -3L18 2", 2.4, "#dfe6f5"); gel("M-19 1Q0 -5 19 1Q22 20 0 25Q-22 20 -19 1Z", "pearl", [-7, 4, 6, 3]); [8, 13.5].forEach((y) => line(`M-13 ${y}Q0 ${y - 3} 13 ${y}`, 1.8, "#a9b6d2")); }, { sx: 1 + 0.03 * c * p, sy: 1 + 0.03 * c * p });
  } },
  hush: { ar: "اسكت", en: "Hush", c: "lapis", say: ["Between us", "Hush", "Not a word"], dur: 1500, draw(t, p) {
    const k = t > 0 && t < 1 ? bump(0.1, 0.9, t) : 0, y = mix(0, -2.5, k) * sin(t * TAU * 2); shadow();
    stand(() => { plain("lapis"); eyes({ o: 1 - 0.4 * p, lx: k * 2.5 }); p > 0.6 && brows(2, -15); oval(0, 9.5, 4, 3.4); at(1, 20 + y, () => { gel(once("finger", () => melt([cap(0, -14, 0, 4, 4.3), box(2, 9, 9.6, 8, 6)], 3)), "sky", [-1, -12, 1.8, 4, 0]); line("M2 5.5H9M2 10H9", 1.9, COLORS.sky[2], 0.5); }, 4); }, { r: -5 * k * p });
  } },
  plead: { ar: "بيترجى", en: "Pleading", c: "pink", say: ["Please", "Begging", "For my sake"], dur: 2000, draw(t, p) {
    const k = bump(0, 1, t), r = mix(6.6, 9.6, p), q = sin(t * TAU * 5) * 0.5 * k; shadow();
    stand(() => { plain("pink"); cheeks(0.9, 8); [-1, 1].forEach((s) => { oval(s * 12, -3, r, r * 1.06); oval(s * 12 - r * 0.3 + q, -3 - r * 0.36, r * 0.36, r * 0.4, "#fff"); oval(s * 12 + r * 0.32 + q, -3 + r * 0.36, r * 0.2, r * 0.2, "#fff", 0.9); oval(s * 12, -3 + r * 0.72, r * 0.6, r * 0.2, "#8fb7ff", 0.55 * p); }); brows(-3, -18 - p); line("M-5 14Q0 10.4 5 14", 3.2); p > 0.75 && tear(-20, 8 + 3 * k, 0.75); }, { sy: 1 - 0.05 * k * p, sx: 1 + 0.02 * k });
  } },
  awkward: { ar: "محرج", en: "Awkward", c: "lilac", say: ["Ahem", "Awkward", "Oh no"], dur: 1500, draw(t, p) {
    const k = bump(0, 1, t), sh = sin(t * TAU * 10) * k * p; shadow();
    at(sh, 0, () => stand(() => { plain("lilac"); eyes({ h: 6.4 + p, lx: sin(t * TAU * 1.5) * 3.4 * k }); const w = 10 + 3 * p; solid(rr(-w, 6, w * 2, 10, 4.6)); solid(rr(-w + 2, 7.8, w * 2 - 4, 6.4, 2.8), "#fff"); [-0.5, 0, 0.5].forEach((v) => line(`M${n(w * v)} 8V14`, 1.3)); line(`M${n(-w + 2.5)} 11H${n(w - 2.5)}`, 1.3); p > 0.5 && tear(24, mix(-22, 2, t > 0 && t < 1 ? t : 0.2), 0.85, t > 0 && t < 1 ? 1 - ss(0.75, 1, t) : 1, 8); }));
  } },
  doubt: { ar: "شاكك", en: "Doubtful", c: "teal", say: ["Sure?", "Doubtful", "Not buying it"], dur: 1700, draw(t, p) {
    const k = bump(0, 1, t); shadow();
    stand(() => { plain("teal"); eye(-11.5, -4, { o: 0.62, lx: 1.5 * k }); eye(12, -6, { h: 7, w: 3.9, lx: 1.5 * k }); line("M-18 -12L-6.5 -10.5", 3.3); line(`M5.5 ${n(-17 - 4 * p - 3 * k)}Q12 ${n(-24 - 4 * p - 3 * k)} 19 ${n(-17.5 - 3 * p - 3 * k)}`, 3.3); line(`M-7 ${n(12 + p)}Q1 9.5 8 ${n(11 - p)}`, 3.4); }, { r: -6 * p * k, x: 2 * k });
  } },
  salute: { ar: "حاضر", en: "Salute", c: "lapis", say: ["Got it", "At your service", "Yes, sir"], dur: 1400, draw(t, p) {
    const k = t > 0 && t < 1 ? spring(clamp(t * 2.2)) : 1, e = bump(0, 0.3, t); shadow();
    stand(() => { plain("lapis"); eyes({ h: 6.4 }); brows(1.6 * p, -15.5); line(`M-7 11Q0 ${n(11 + 3 * p)} 7 11`, 3.4); at(mix(44, 25, k), mix(26, -19, k), () => gel(once("flat", () => melt([cap(-9, 0, 5, 0, 5.6), cap(4, 3, 13, 9, 4.6), cap(-2, 4, -5, 7.6, 2.8)], 3)), "sky", [-4, -2.4, 5, 2, 0]), mix(60, 26, k)); }, { sy: 1 + 0.05 * e * p, sx: 1 - 0.03 * e * p });
  } },
  facepalm: { ar: "لا حول الله", en: "Facepalm", c: "orange", say: ["Oh dear", "Facepalm", "Hopeless"], dur: 1800, draw(t, p) {
    const k = t > 0 && t < 1 ? spring(clamp(t * 2.4)) : 1, a = sin(t * TAU * 2.5) * bump(0.3, 1, t); shadow();
    stand(() => { plain("orange"); eye(-11.5, -5, { o: 0.1 }); eye(11.5, -5, { o: 0.1 }); brows(-2, -15); line("M-9 14.5Q-2 10 5 14.5", 3.4); at(mix(30, 8, k), mix(34, -11, k), () => gel(HAND(), "sand", [-5, 6, 6, 5]), mix(40, -34, k), 0.58); }, { r: a * 6 * p + 4 * p });
  } },
  shrug: { ar: "معرفش", en: "Shrug", c: "violet", say: ["Maybe", "Don't know", "No idea"], dur: 1500, draw(t, p) {
    const k = 0.25 + 0.75 * bump(0, 1, t); shadow();
    stand(() => { plain("violet"); eyes({ lx: 2.4 * sin(t * TAU), ly: -1.5 }); [-1, 1].forEach((s) => line(`M${s * 7} ${n(-16 - 4 * k)}Q${s * 12} ${n(-20 - 4 * k)} ${s * 17.5} ${n(-15.5 - 4 * k)}`, 3)); line(`M-7 12Q0 ${n(8 - p)} 7.5 11`, 3.4); [-1, 1].forEach((s) => at(s * (34 + 3 * k), mix(13, -3, k * mix(0.6, 1, p)), () => gel(once("up", () => melt([cap(-7, 0, 6, 0, 5), cap(-4, -2, -8, -7, 3)], 3)), "lilac", [-2, -2, 4, 1.8, 0]), s * -16, -s, 1)); }, { y: -2 * k, sy: 1 + 0.03 * k });
  } },
  relief: { ar: "الحمد لله", en: "Phew", c: "coral", say: ["Phew", "Relieved", "That was close"], dur: 1700, draw(t, p) {
    const u = t > 0 && t < 1 ? t : 0.15, k = bump(0, 1, t); shadow();
    stand(() => { plain("coral"); cheeks(0.6); arcs(1); grin(10 + 2 * p, 7 + 4 * p, 5); tear(-21, mix(-24, 2, ss(0, 1, u)), 1.15 + 0.3 * p, 1 - ss(0.75, 1, u), 10); }, { sy: 1 - 0.07 * k * p, sx: 1 + 0.05 * k * p });
  } },
  huff: { ar: "نافخ", en: "Huff", c: "red", say: ["Annoyed", "Huffing", "Holding it in"], dur: 1500, draw(t, p) {
    const k = bump(0, 1, t); shadow();
    t > 0 && t < 1 && [-1, 1].forEach((s) => [0, 0.25, 0.5].forEach((d, i) => { const u = clamp(t * 1.5 - d); u > 0 && u < 1 && at(s * mix(9, 44, u), mix(8, 22 - i * 3, u), () => gel(once("puff", () => closed(blob(2, 6))), "pearl"), 0, mix(0.4, 1.4, u), undefined, 0.9 * (1 - u)); }));
    stand(() => { plain("red"); arcs(-0.8, -3); line("M-19 -13L-6.5 -9.5M19 -13L6.5 -9.5", 3.8); line("M-7 14Q0 9.4 7 14", 3.4); oval(-3, 6, 1.5, 1.2); oval(3, 6, 1.5, 1.2); cheeks(0.7 * k); }, { sx: 1 + 0.07 * k * p, sy: 1 + 0.05 * k * p });
  } },
  flushed: { ar: "اتحرج", en: "Flushed", c: "pink", say: ["Oh", "Blushing", "Lost for words"], dur: 1700, draw(t, p) {
    const k = bump(0, 1, t); shadow();
    stand(() => { plain("pink"); oval(-20, 7, 9, 6.5, "#ff2f63", 0.2 + 0.3 * p + 0.2 * k); oval(20, 7, 9, 6.5, "#ff2f63", 0.2 + 0.3 * p + 0.2 * k); whites(8 + p, sin(t * TAU) * 1.5 * k, 0, 2.9); [-1, 1].forEach((s) => line(`M${s * 8} ${n(-19 - 2 * p)}Q${s * 12} ${n(-22 - 2 * p)} ${s * 17} ${n(-19 - p)}`, 2.8)); line("M-4 13H4", 3.3); }, { sx: 1 - 0.04 * k * p, sy: 1 + 0.04 * k * p });
  } },
});
/** a fist with the thumb crossing the first finger: the small heart people make with one hand */
const snap = (k) => {
  gel(rr(-11, 24, 24, 13, 5), "lapis", [-4, 28, 5, 1.8, 0]);
  gel(once("sn1", () => melt([cap(10, 5, -5, -15, 5)], 1)), "sand", [-1, -12, 2, 4.4, -36]);
  gel(once("sn2", () => melt([box(1, 14, 13, 12.5, 9), cap(9, 6.5, 12.5, 7, 4.6), cap(9, 14, 13, 14.5, 4.6), cap(8, 21, 11.5, 21.5, 4.3)], 2.5)), "sand", [-4, 8, 5, 4]);
  [10.6, 18].forEach((v) => line(`M6 ${v}Q11 ${v + 1} 16 ${v - 0.4}`, 1.9, COLORS.sand[2], 0.6));
  g(`rotate(${n(k)} -8 12)`, () => { gel(once("sn3", () => melt([cap(-8, 13, 7.5, -13.5, 5), disc(-7, 14, 7, 7)], 3)), "sand", [2.4, -8, 2, 5.4, 32]); line("M6.4 -16.4Q9.6 -15.6 10 -12.6", 1.7, "#fff", 0.75); });
};
FEELINGS.fingerheart = { ar: "قلب بالصوابع", en: "Finger heart", c: "pink", hand: 1, say: ["A little love", "Love you", "Love you so much"], dur: 1900, draw(t, p) {
  const k = t > 0 && t < 1 ? bump(0, 1, t) : 0, be = 1 + 0.18 * (bump(0.05, 0.25, t) + 0.7 * bump(0.3, 0.5, t)) * mix(0.6, 1.4, p), y = sin(t * TAU * 2) * 1.6 * k; shadow();
  stand(() => { body(ROUND, "pink"); cheeks(0.9); p > 0.72 ? arcs(1) : eyes({ h: 6.6, w: 3.7 }); p > 0.45 ? grin(7 + 3 * p, 3 + 6 * p, 6.5) : smile(6, 4, 8); }, { r: -13 - 5 * k * p, x: -8, sx: 0.94, sy: 0.94 });
  at(24, 10 + y, () => snap(-3 + 5 * sin(t * TAU * 2) * k), 4 + 4 * k, 0.98);
  at(25, -23 + y, () => gel(closed(HEART), "red", [-17, -18, 9, 6]), 10, mix(0.27, 0.36, p) * be);
  const c = Math.round(mix(0, 6, p)); if (t > 0 && t < 1) for (let i = 0; i < c; i++) { const u = clamp((t - 0.12 - i * 0.09) / 0.55); if (u > 0 && u < 1) at(25 + (rnd(i + 3) - 0.5) * 46 * u, mix(-20, -64, u), () => gel(LITTLE, i % 2 ? "rose" : "red"), sin(u * 6 + i) * 18, mix(0.6, 1.3, rnd(i)) * bump(-0.25, 1, u)); }
} };
