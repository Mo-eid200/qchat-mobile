// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// Every other emoji: open artwork in the OpenQCore material, moving by what it is.
import { ROUND, TAU, PI, sin, cos, abs, mix, clamp, ss, bump, spring, n, rnd, put, at, closed, shadow, hop, burst, spark, oval, tint, sheen } from "./pen.js";

// what each group of the Unicode list is
const NAMED = [[/^face-costume/, "spook"], [/^face-/, "face"], [/^(cat|monkey)-face/, "animal"], [/^animal-bug/, "bug"], [/^animal-bird/, "bird"], [/^animal-marine/, "swim"], [/^animal/, "animal"], [/^plant/, "sway"], [/^(drink|dishware)/, "tilt"], [/^food/, "bite"], [/^transport-ground/, "drive"], [/^transport-water/, "swim"], [/^transport-air/, "fly"], [/^(place|hotel)/, "rise"], [/^time/, "ring"], [/^sky/, "glow"], [/^sport/, "bounce"], [/^(award|event)/, "shine"], [/^(music|sound|musical-instrument)/, "music"], [/^(tool|lock|household)/, "swing"], [/^person-(activity|sport)/, "run"], [/^(person|family)/, "nod"], [/^(hand|body)/, "hand"], [/flag$/, "flag"], [/^arrow/, "nudge"], [/^heart/, "beat"]];
export const kindOf = (group) => NAMED.find(([r]) => r.test(group))?.[1] ?? "pop";
const LENGTH = { face: 1400, spook: 1600, animal: 1300, bug: 1500, bird: 1500, swim: 2200, sway: 2200, tilt: 1700, bite: 1200, drive: 1800, fly: 2000, rise: 1300, ring: 1400, glow: 2400, bounce: 1500, shine: 1600, music: 1800, swing: 1300, run: 1400, nod: 1300, hand: 1300, flag: 2000, nudge: 1100, beat: 1400, pop: 1200 };

const FACE = { "face-smiling": "#ff8a63", "face-affection": "#ff6f9c", "face-tongue": "#ff7d5c", "face-hand": "#ff9d4a", "face-neutral-skeptical": "#b58bf2", "face-sleepy": "#6a72cf", "face-unwell": "#8fc763", "face-hat": "#ff9d4a", "face-glasses": "#4a7df5", "face-concerned": "#62a4f7", "face-negative": "#ef4a45" };
/** how one kind moves: x, y, turn, size, and the place it turns around */
const MOVE = {
  face: (t, p) => { const h = hop(t, 2) * mix(4, 17, p); return { y: -h, r: sin(t * TAU * 1.5) * (1 - t) * mix(3, 11, p), lift: h / 24, sx: 1 + 0.05 * bump(0, 1, t) * p, sy: 1 - 0.05 * bump(0, 1, t) * p }; },
  spook: (t, p) => ({ y: -6 * bump(0, 1, t) * p + sin(t * TAU * 2) * 2 * (1 - t), x: sin(t * TAU * 2) * mix(2, 7, p) * (1 - t), sx: 1 + 0.16 * p * bump(0, 0.6, t), sy: 1 + 0.16 * p * bump(0, 0.6, t), lift: 0.3 * bump(0, 1, t) }),
  animal: (t, p) => { const h = hop(t, 2) * mix(6, 20, p), q = h / 90; return { y: -h, sx: 1 - q, sy: 1 + q, r: sin(t * TAU) * mix(3, 8, p), lift: h / 24 }; },
  bug: (t, p) => ({ x: sin(t * TAU * 2) * mix(5, 15, p) * bump(0, 1, t), y: -abs(sin(t * TAU)) * mix(5, 15, p) + sin(t * TAU * 12) * bump(0, 1, t), r: cos(t * TAU * 2) * 10 * bump(0, 1, t), lift: 0.5 * bump(0, 1, t) }),
  bird: (t, p) => { const k = bump(0, 1, t); return { y: -k * mix(8, 24, p) + sin(t * TAU * 6) * 2 * k, r: -8 * k, sy: 1 + 0.06 * sin(t * TAU * 6) * k, lift: k }; },
  swim: (t, p) => ({ x: sin(t * TAU) * mix(4, 11, p), y: sin(t * TAU * 2) * mix(2, 6, p), r: cos(t * TAU) * mix(3, 9, p) - mix(3, 9, p) * (1 - bump(-0.001, 1.001, t)) * 1 }),
  sway: (t, p) => ({ r: sin(t * TAU * 1) * mix(5, 14, p), foot: 1, sy: 1 + 0.03 * bump(0, 1, t) }),
  tilt: (t, p) => ({ r: -bump(0.05, 0.75, t) * mix(12, 32, p) + sin(t * TAU * 4) * 2 * (1 - t), y: -5 * bump(0, 0.8, t) * p, foot: 1 }),
  bite: (t, p) => { const k = bump(0, 0.3, t) + 0.6 * bump(0.32, 0.56, t) + 0.35 * bump(0.6, 0.84, t), q = k * mix(0.06, 0.17, p); return { sx: 1 + q, sy: 1 - q, r: sin(t * TAU * 2) * 5 * (1 - t) * p, foot: 1 }; },
  drive: (t, p) => { const k = ss(0.14, 0.52, t), b = ss(0.56, 1, t), far = mix(26, 110, p); return { x: t < 0.54 ? 5 * bump(0, 0.16, t) - k * far : (1 - spring(b)) * far, y: -abs(sin(t * TAU * 9)) * 1.6 * bump(0, 1, t), r: t < 0.54 ? 3 * bump(0, 0.3, t) : -3 * bump(0.56, 1, t), o: p > 0.35 && t > 0.5 && t < 0.58 ? 0 : 1, low: 1 }; },
  fly: (t, p) => { const k = ss(0.1, 0.5, t), b = ss(0.54, 1, t), far = mix(24, 84, p); return t < 0.52 ? { x: k * far, y: -k * far, r: -5 * k, o: p > 0.35 && t > 0.48 ? 0 : 1, lift: k } : { x: -(1 - spring(b)) * far, y: (1 - spring(b)) * far * 0.8, o: p > 0.35 && t < 0.56 ? 0 : 1, lift: 1 - b }; },
  rise: (t, p) => { const k = t > 0 && t < 1 ? spring(t * 1.3) : 1, a = mix(0.25, 0.75, p); return { sy: 1 - a + a * k, sx: 1 + (1 - k) * 0.25 * p, foot: 1 }; },
  ring: (t, p) => ({ r: sin(t * TAU * 9) * mix(6, 16, p) * (1 - t) * (t > 0 ? 1 : 0), y: -4 * bump(0, 1, t) * p }),
  glow: (t, p) => ({ r: sin(t * TAU) * mix(4, 14, p), sx: 1 + 0.12 * bump(0, 1, t) * mix(0.5, 1, p), sy: 1 + 0.12 * bump(0, 1, t) * mix(0.5, 1, p), y: -3 * bump(0, 1, t) }),
  bounce: (t, p) => { const h = hop(t, 3) * mix(10, 32, p); return { y: -h, r: ss(0, 1, t) * 360 * (p > 0.6 ? 1 : 0) + sin(t * TAU) * 12 * (1 - t), sy: 1 - (h < 3 && t > 0.05 && t < 0.95 ? 0.1 * p : 0), lift: h / 32 }; },
  shine: (t, p) => ({ y: -bump(0, 0.8, t) * mix(4, 10, p), sx: 1 + 0.13 * bump(0, 0.6, t), sy: 1 + 0.13 * bump(0, 0.6, t), r: sin(t * TAU * 2) * 6 * (1 - t) * p, lift: 0.3 * bump(0, 1, t) }),
  music: (t, p) => ({ r: sin(t * TAU * 2) * mix(5, 13, p) * bump(0, 1, t), y: -abs(sin(t * TAU * 2)) * mix(2, 7, p) * bump(0, 1, t) }),
  swing: (t, p) => ({ r: (-bump(0, 0.3, t) + 0.8 * bump(0.24, 0.5, t) - 0.35 * bump(0.5, 0.8, t)) * mix(12, 32, p) }),
  run: (t, p) => ({ y: -hop(t, 4) * mix(4, 11, p), x: -sin(t * PI) * mix(3, 14, p), r: -5 * bump(0, 1, t) * p, lift: hop(t, 4) * 0.4 }),
  nod: (t, p) => { const h = hop(t, 2) * mix(3, 10, p); return { y: -h, r: sin(t * TAU * 1.5) * (1 - t) * mix(3, 8, p), lift: h / 24, foot: 1 }; },
  hand: (t, p) => ({ r: sin(t * TAU * 2) * bump(0, 1, t) * mix(8, 20, p), foot: 1, sx: 1 + 0.1 * bump(0, 0.5, t) * p, sy: 1 + 0.1 * bump(0, 0.5, t) * p }),
  flag: (t, p) => ({ r: sin(t * TAU) * mix(2, 7, p), skew: sin(t * TAU * 2) * mix(3, 9, p), sx: 1 + 0.06 * bump(0, 1, t) * p, sy: 1 + 0.06 * bump(0, 1, t) * p }),
  nudge: (t, p) => { const k = (bump(0, 0.35, t) + 0.5 * bump(0.38, 0.7, t)) * mix(0.1, 0.26, p); return { sx: 1 + k, sy: 1 + k }; },
  beat: (t, p) => { const k = (bump(0, 0.2, t) + 0.75 * bump(0.24, 0.44, t)) * mix(0.1, 0.26, p); return { sx: 1 + k, sy: 1 + k, lift: k }; },
  pop: (t, p) => { const k = t > 0 && t < 1 ? 1 - spring(t * 1.4) : 0; return { sx: 1 + 0.1 * bump(0, 0.6, t) * mix(1, 2, p), sy: 1 + 0.1 * bump(0, 0.6, t) * mix(1, 2, p), r: -k * mix(5, 15, p) + sin(t * TAU * 2) * 4 * (1 - t) * p, y: -4 * bump(0, 0.7, t) * p }; },
};

let faceId = 0;
/** item: { art, kind, group, tone: colour changes for a skin tone } */
export function generic(item) {
  const { art, kind, group, tone } = item, face = kind === "face" && !art.flag, own = face ? FACE[group] ?? "#ff8a63" : null;
  const pieces = () => {
    if (art.flag) { const c = "f" + (++faceId); put(`<clipPath id="${c}"><path d="${FLAG}"/></clipPath><g clip-path="url(#${c})"><g transform="translate(-42 -42) scale(.1641)">${art.flag.replace(/id="([^"]+)"/g, `id="$1${c}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${c})`).replace(/href="#([^"]+)"/g, `href="#$1${c}"`)}</g></g>`); sheen(FLAG, 1); return; }
    art.p.forEach(([f, d, o, even], i) => {
      let c = f; if (face && /^#(ffb02e|ffc83d)$/.test(f)) c = own; else if (tone?.[f]) c = tone[f];
      const path = face && i === art.big && f === "#ffb02e" ? ROUNDED : d;
      put(`<path d="${path}" fill="${tint(c)}"${o != null && o < 1 ? ` opacity="${o}"` : ""}${even ? ' fill-rule="evenodd"' : ""}/>`);
      if (i === art.big) sheen(path, face ? 1 : 0.8);
    });
  };
  return { dur: LENGTH[kind] ?? 1200, draw(t, p) {
    const m = MOVE[kind](t, p), still = t <= 0 || t >= 1, v = still ? {} : m, base = v.foot ? 40 : 0;
    if (!v.low || !v.x) shadow(clamp(v.lift ?? 0), face ? 1 : 0.95);
    // strong ones send small copies of themselves up
    if (!still && p > 0.68 && kind !== "flag") for (let i = 0; i < Math.round(mix(2, 5, ss(0.68, 1, p))); i++) { const u = clamp((t - 0.12 - i * 0.09) / 0.6); if (u > 0 && u < 1) at((rnd(i + 2) - 0.5) * 84, mix(6, -58, u), pieces, sin(u * 6 + i) * 18, mix(0.16, 0.27, rnd(i + 5)), undefined, bump(0, 1, u)); }
    if (!still && (kind === "shine" || kind === "glow")) burst(clamp(t * 1.15), p, 38, 58, Math.round(3 + 6 * p), (x, y, o, i) => spark(x, y, 0.25 + 0.5 * o, i % 2 ? "#fff" : "#f6c982", o));
    if (!still && kind === "drive") for (let i = 0; i < 4; i++) { const u = clamp((t - 0.1 - i * 0.07) / 0.35); u > 0 && u < 1 && oval(44 + 12 * u - i * 5, 27 - 8 * u, 3 + 5 * u, 3 + 5 * u, "#dfe4f2", 0.5 * (1 - u)); }
    put(`<g transform="translate(${n(v.x ?? 0)} ${n((v.y ?? 0) + base)}) rotate(${n(v.r ?? 0)})${v.skew ? ` skewY(${n(v.skew)})` : ""} scale(${n(face ? (v.sx ?? 1) * 0.97 : (v.sx ?? 1))} ${n(face ? (v.sy ?? 1) * 0.97 : (v.sy ?? 1))}) translate(0 ${-base})"${v.o === 0 ? ' opacity="0"' : ""}>`); pieces(); put("</g>");
  } };
}
const ROUNDED = closed(ROUND.map(([x, y]) => [x * 1.14, y * 1.14])), FLAG = closed(ROUND.map(([x, y]) => [x * 1.13, y * 1.13]));
