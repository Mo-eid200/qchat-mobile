// OpenQCore symbols v1.2.0. This file comes from the openqcore-symbols library: change it there, then run its sync.
/**
 * OpenQCore living ink: the pen.
 *
 * Every symbol is drawn by code as hand-inked shapes on a 24-unit grid, then
 * handed out as plain SVG path data. The same file runs on the websites and in
 * the mobile app, so a symbol looks identical everywhere.
 */
export type Pt = [number, number];
/** i = the ink line (takes the text colour), a = the colour wash under it. */
export type Tone = "i" | "a";
export interface Layer { d: string; tone: Tone; o: number }

type Mat = [number, number, number, number, number, number];
export interface Move { x?: number; y?: number; r?: number; s?: number; sx?: number; sy?: number; o?: number; at?: Pt }
export interface StrokeOpts { a?: number; b?: number; ac?: boolean; tip?: number; raw?: boolean; min?: number }

export const TAU = Math.PI * 2;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** smoothstep between a and b */
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0 → 1 → 0 */
export const up = (t: number) => Math.sin(clamp(t) * Math.PI);
/** a swing that dies out */
export const wag = (t: number) => (t >= 1 ? 0 : Math.sin(t * TAU * 2) * (1 - t));

const rnd = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };

// pen state: reset for every symbol
let layers: Layer[] = [];
let mat: Mat = [1, 0, 0, 1, 0, 0];
let alpha = 1;
let seed = 3;
let id = 0;
let weight = 1;
const res = 8;

const f2 = (n: number) => String(Math.round(n * 100) / 100);

/** Drops points that do not change the shape, to keep the markup small. */
function simplify(p: Pt[], tol: number): Pt[] {
  if (p.length < 4) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop() as [number, number];
    const [ax, ay] = p[s], [bx, by] = p[e];
    const len = Math.hypot(bx - ax, by - ay);
    let best = 0, at = -1;
    for (let i = s + 1; i < e; i++) {
      const d = len < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / len;
      if (d > best) { best = d; at = i; }
    }
    if (best > tol && at > 0) { keep[at] = 1; stack.push([s, at], [at, e]); }
  }
  return p.filter((_, i) => keep[i]);
}

function fill(p: Pt[], tone: Tone) {
  const [a, b, c, d, e, f] = mat;
  const q = simplify(p.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f] as Pt), 0.025);
  const path = "M" + q.map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L") + "Z";
  const o = Math.round(alpha * 100) / 100;
  if (o <= 0) return;
  const last = layers[layers.length - 1];
  if (last && last.tone === tone && last.o === o) last.d += path;
  else layers.push({ d: path, tone, o });
}

export function smooth(p: Pt[], n = res, closed = false): Pt[] {
  const o: Pt[] = [], N = p.length;
  const at = (i: number) => (closed ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = at(i - 1), b = at(i), q = at(i + 1), d = at(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const h = (u: number, v: number, w: number, x: number) => 0.5 * (2 * v + (w - u) * t + (2 * u - 5 * v + 4 * w - x) * t * t + (3 * v - u - 3 * w + x) * t ** 3);
      o.push([h(a[0], b[0], q[0], d[0]), h(a[1], b[1], q[1], d[1])]);
    }
  }
  if (!closed) o.push(p[N - 1]);
  return o;
}

/** The part of a line between two fractions of its length. */
export function trim(p: Pt[], from: number, to: number): Pt[] {
  const L = [0];
  for (let i = 1; i < p.length; i++) L[i] = L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const T = L[L.length - 1], a = from * T, b = to * T, o: Pt[] = [];
  for (let i = 1; i < p.length; i++) {
    const s = L[i - 1], e = L[i], n = e - s || 1;
    if (e <= a || s >= b) continue;
    const q = (t: number): Pt => [mix(p[i - 1][0], p[i][0], t), mix(p[i - 1][1], p[i][1], t)];
    if (!o.length) o.push(q(Math.max(0, (a - s) / n)));
    o.push(q(Math.min(1, (b - s) / n)));
  }
  return o;
}

/** One ink stroke: thick and thin like a pen, with a slightly unsteady hand. */
export function K(p: Pt[], w = 1.3, { a = 0, b = 1, ac, tip = 0.42, raw, min = 0.02 }: StrokeOpts = {}) {
  id++;
  if (b <= min) return;
  let q = raw ? p : smooth(p);
  const me = id;
  const noise = (i: number, k: number) => mix(rnd(Math.floor(i / 7) + me * k, seed), rnd(Math.floor(i / 7) + 1 + me * k, seed), (i % 7) / 7) * 0.24;
  q = trim(q.map((v, i): Pt => [v[0] + noise(i, 9), v[1] + noise(i, 31)]), a, b);
  const n = q.length;
  if (n < 2) return;
  const l: Pt[] = [], r: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const u = q[Math.max(0, i - 1)], v = q[Math.min(n - 1, i + 1)], d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
    const nx = -(v[1] - u[1]) / d, ny = (v[0] - u[0]) / d, s = i / (n - 1);
    const h = ((w * weight) / 2) * (0.62 + 0.6 * Math.abs(nx * 0.8 + ny * 0.6)) * mix(tip, 1, Math.min(1, Math.sin(Math.PI * s) * 2.4));
    l.push([q[i][0] + nx * h, q[i][1] + ny * h]);
    r.unshift([q[i][0] - nx * h, q[i][1] - ny * h]);
  }
  fill(l.concat(r), ac ? "a" : "i");
}

/** Straight strokes: [x1, y1, x2, y2] each, barely bowed like a real hand. */
export function Ls(lines: [number, number, number, number][], w = 1.3, o: StrokeOpts = {}) {
  lines.forEach(([x, y, u, v]) => {
    const d = Math.hypot(u - x, v - y) || 1;
    K([[x, y], [(x + u) / 2 + (-(v - y) / d) * 0.16, (y + v) / 2 + ((u - x) / d) * 0.16], [u, v]], w, { tip: 0.6, ...o });
  });
}

/** The colour wash: a loose patch that sits under the line. */
export function W(p: Pt[], o = 1) {
  id++;
  const keep = alpha, me = id;
  alpha *= o;
  fill(smooth(p.map((v, i): Pt => [v[0] + rnd(i + me * 7, seed) * 0.3, v[1] + rnd(i + me * 13, seed) * 0.3]), 6, true), "a");
  alpha = keep;
}

/** Points of a loose ellipse, for W. */
export const E = (x: number, y: number, r: number, q = r, n = 11): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * TAU, k = 1 + 0.07 * Math.sin(i * 2.6); return [x + r * k * Math.cos(a), y + q * k * Math.sin(a)]; });

/** An ink dot. */
export function D(x: number, y: number, r: number, ac = false) {
  id++;
  const me = id;
  fill(smooth(E(x, y, r, r, 8).map((v, i): Pt => [v[0] + rnd(i + me * 5, seed) * r * 0.2, v[1] + rnd(i + me * 3, seed) * r * 0.2]), 4, true), ac ? "a" : "i");
}

/** A rounder, calmer dot, for symbols that are shown large. */
export function Disc(x: number, y: number, r: number, ac = false) {
  id++;
  fill(smooth(Array.from({ length: 12 }, (_, i): Pt => { const a = (i / 12) * TAU, k = r * (1 + 0.035 * Math.sin(a * 2 + x)); return [x + k * Math.cos(a), y + k * Math.sin(a)]; }), 5, true), ac ? "a" : "i");
}

/** A filled four-point star. */
export function Star(x: number, y: number, r: number, ac = false) {
  id++;
  fill(Array.from({ length: 48 }, (_, i): Pt => { const a = (i / 48) * TAU, c = Math.cos(a), n = Math.sin(a); return [x + r * Math.sign(c) * Math.abs(c) ** 2.6, y + r * Math.sign(n) * Math.abs(n) ** 2.6]; }), ac ? "a" : "i");
}

/** Points of a drawn circle (it overlaps itself a little, like a pen does). */
export const O = (x: number, y: number, r: number, q = r, s = -2, l = 1.07): Pt[] =>
  Array.from({ length: 40 }, (_, i): Pt => { const a = s + (i / 39) * TAU * l, k = 1 + 0.035 * Math.sin(a * 2) + i * 0.0012; return [x + r * k * Math.cos(a), y + q * k * Math.sin(a)]; });

/** Draws a group moved, turned or scaled around a point. */
export function G(draw: () => void, { x = 0, y = 0, r = 0, s = 1, sx = 1, sy = 1, o = 1, at = [12, 12] }: Move = {}) {
  const keep = mat, ka = alpha;
  const t = (r * Math.PI) / 180, co = Math.cos(t), si = Math.sin(t), kx = s * sx, ky = s * sy;
  const e = at[0] + x - (co * kx * at[0] - si * ky * at[1]), f = at[1] + y - (si * kx * at[0] + co * ky * at[1]);
  const m: Mat = [co * kx, si * kx, -si * ky, co * ky, e, f];
  mat = [
    keep[0] * m[0] + keep[2] * m[1], keep[1] * m[0] + keep[3] * m[1],
    keep[0] * m[2] + keep[2] * m[3], keep[1] * m[2] + keep[3] * m[3],
    keep[0] * m[4] + keep[2] * m[5] + keep[4], keep[1] * m[4] + keep[3] * m[5] + keep[5],
  ];
  alpha *= o;
  draw();
  mat = keep;
  alpha = ka;
}

export const fade = (o: number, draw: () => void) => G(draw, { o });

/** Runs a drawing and returns its layers. */
export function record(draw: (t: number) => void, t: number, frame: number, w: number): Layer[] {
  layers = []; mat = [1, 0, 0, 1, 0, 0]; alpha = 1; id = 0; seed = frame; weight = w;
  draw(t);
  const out = layers;
  layers = [];
  return out;
}
