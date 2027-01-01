// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// Finds the drawing for any emoji. OpenQCore's own are always here; the rest arrive in small packs.
import { render, mix, clamp, ss } from "./pen.js";
import { FEELINGS } from "./feelings.js";
import { SIGNS } from "./signs.js";
import { generic, kindOf } from "./generic.js";
import { OWN, ALSO, HANDS, ONE_HAND, LEVEL, TYPED } from "./map.js";

export { OWN, LEVEL, TYPED };
export const DRAWN = { ...FEELINGS, ...SIGNS };
export const REST = 0.45;
const TONES = /[\u{1f3fb}-\u{1f3ff}]/gu;
export const toneOf = (c) => { const m = c.match(TONES); return m ? m[0].codePointAt(0) - 0x1f3fa : 0; };
export const bare = (c) => c.replace(TONES, "");
export const hexOf = (c) => [...bare(c)].map((x) => x.codePointAt(0).toString(16).padStart(4, "0")).filter((x) => x !== "fe0f").join("-");

const own = new Map();
for (const [name, l] of Object.entries(OWN)) l.forEach((c, i) => { const one = [...split(c)]; if (one.length === 1) own.set(hexOf(c), { name, p: l[1] === c + c || (i === 0 && l[1].startsWith(c)) ? REST : LEVEL[i] }); });
for (const [c, [name, p]] of Object.entries(ALSO)) own.set(hexOf(c), { name, p });

// ── finding emoji in text ── (ranges, not \p{…}, so it also runs on phones with an older engine)
const SOLO = "⌚⌛⏩-⏬⏰⏳◽◾☔☕♈-♓♿⚓⚡⚪⚫⚽⚾⛄⛅⛎⛔⛪⛲⛳⛵⛺⛽✅✊✋✨❌❎❓-❕❗➕-➗➰➿⬛⬜⭐⭕❤☺☹✌☝";
const BASE = `(?:[\\u{1f000}-\\u{1faff}]|[${SOLO}]|[\\u00a9\\u00ae\\u203c-\\u3299](?=[\\ufe0f\\u{1f3fb}-\\u{1f3ff}]))`, MOD = "(?:\\ufe0f|[\\u{1f3fb}-\\u{1f3ff}])?";
const ONE = `(?:[\\u{1f1e6}-\\u{1f1ff}]{2}|[0-9#*]\\ufe0f?\\u20e3|${BASE}${MOD}(?:\\u200d(?:[\\u{1f000}-\\u{1faff}]|[\\u2190-\\u2bff])${MOD})*[\\u{e0020}-\\u{e007f}]*)`;
const FIND = new RegExp(`(${ONE})\\1*`, "gu"), EACH = new RegExp(ONE, "gu");
function split(s) { return s.match(new RegExp("(?:[\\u{1f1e6}-\\u{1f1ff}]{2}|[0-9#*]\\ufe0f?\\u20e3|[\\u{1f000}-\\u{1faff}\\u203c-\\u3299\\u00a9\\u00ae](?:\\ufe0f|[\\u{1f3fb}-\\u{1f3ff}])?(?:\\u200d[\\u{1f000}-\\u{1faff}\\u2190-\\u2bff](?:\\ufe0f|[\\u{1f3fb}-\\u{1f3ff}])?)*[\\u{e0020}-\\u{e007f}]*)", "gu")) ?? []; }
/** text → pieces: strings, and { char, power, raw } for each emoji. 😂😂😂 is one 😂 at full strength. */
export function parse(text) {
  const out = []; let at = 0;
  for (const m of text.matchAll(FIND)) { if (m.index > at) out.push(text.slice(at, m.index)); const char = m[1], k = m[0].length / char.length; out.push({ char, power: powerOf(char, k), raw: m[0] }); at = m.index + m[0].length; }
  if (at < text.length) out.push(text.slice(at)); return out;
}
/** how strong one emoji is when it is written once, twice, or three times */
export function powerOf(char, times = 1) { const o = own.get(hexOf(char)), p = o ? o.p : REST; return times > 2 || (o && times === 2 && OWN[o.name][2] === char + char) ? 1 : times === 2 ? Math.max(p, 0.76) : p; }
/** nothing but emoji (and how many): a chat shows these large */
export const onlyEmoji = (text) => { const l = parse(text.trim()).filter((x) => typeof x !== "string" || x.trim()); return l.length && l.every((x) => typeof x !== "string") ? l.length : 0; };
/** the text for an emoji held to step 1, 2 or 3 */
export function atStep(char, step) {
  if (step <= 1) return char; const t = toneOf(char), o = own.get(hexOf(char)), c = o ? OWN[o.name][step - 1] : char.repeat(step);
  return o && t ? [...split(c)].map((x) => withTone(x, t)).join("") : c;
}
export const stepOf = (p) => p > 0.84 ? 3 : p > 0.56 ? 2 : 1;
export function withTone(char, t) { if (!t) return bare(char); const [a, ...r] = [...bare(char)]; if (r[0] === "\ufe0f") r.shift(); return a + String.fromCodePoint(0x1f3fa + t) + r.join(""); }
/** the words for a strength: "Giggling", "Laughing", "Dying of laughter" */
export function words(char, p) { const o = own.get(hexOf(char)); if (!o) return ""; const e = DRAWN[o.name]; return e.say?.[p < 0.34 ? 0 : p < 0.72 ? 1 : 2] ?? e.en; }

// ── the full list and the artwork ──
let base = "/emoji/", get = (path) => fetch(base + path).then((r) => { if (!r.ok) throw new Error(`${r.status} ${path}`); return r.json(); });
export const setBase = (url) => { base = url.replace(/\/?$/, "/"); };
/** for apps that carry the files inside: loader(path) → the JSON */
export const setLoader = (f) => { get = async (p) => f(p); };
let index, indexing; const packs = {}, arts = new Map();
export const getIndex = () => index;
export const loadIndex = () => indexing ??= get("index.json").then((d) => {
  index = { tabs: d.tabs, tones: d.tones, by: new Map(), list: d.list.map(([char, label, group, tab, pack, codes, tags, toned]) => ({ char, label, group, tab, pack, codes: codes ? codes.split(" ") : [], tags, toned: !!toned, hex: hexOf(char) })) };
  for (const e of index.list) index.by.set(e.hex, e); return index;
}).catch((e) => { indexing = null; throw e; });
const loadPack = (n) => packs[n] ??= get(`packs/${String(n).padStart(2, "0")}.json`).then((d) => { for (const [h, a] of Object.entries(d)) arts.set(h, a); }).catch((e) => { packs[n] = null; throw e; });

const made = new Map();
/** what draws this emoji, if it is already here: { draw, dur, label, kind, name } */
export function entry(char) {
  const hex = hexOf(char), o = own.get(hex), t = toneOf(char), key = hex + t; if (made.has(key)) return made.get(key);
  let e = null;
  if (o) { const d = DRAWN[o.name]; e = { draw: d.draw, dur: d.dur, label: d.en, name: o.name, kind: "own", p: o.p, tone: HANDS.has(o.name) || ONE_HAND.has(o.name) ? t : 0, mode: HANDS.has(o.name) ? "hands" : "one" }; }
  else { const i = index?.by.get(hex), a = arts.get(hex); if (!i || !a) return null; const kind = kindOf(i.group); e = { ...generic({ art: a, kind, group: i.group, tone: t ? index.tones[t] : null }), label: i.label, kind, hex, p: REST }; }
  made.set(key, e); return e;
}
/** the same, waiting for its pack; null when nobody has drawn it */
export async function find(char) { const e = entry(char); if (e) return e; const i = (await loadIndex()).by.get(hexOf(char)); if (!i) return null; await loadPack(i.pack); return entry(char); }
export const labelOf = (char) => { const o = own.get(hexOf(char)); return index?.by.get(hexOf(char))?.label ?? (o ? DRAWN[o.name].en : ""); };
/** one frame as SVG; the end of a movement is where it began */
export const frame = (e, t, p, id, from) => render(() => e.draw(t >= 1 ? 0 : clamp(t), clamp(p)), id, from, e.tone, e.mode);

// ── search ── by name, by :code:, by what people call it
export function search(q, max = 60) {
  q = q.toLowerCase().replace(/^:|:$/g, "").trim(); if (!q || !index) return []; const w = q.split(/[\s_]+/), out = [];
  for (const e of index.list) {
    const o = own.get(e.hex), names = [e.label, ...e.codes, ...(o ? [DRAWN[o.name].en.toLowerCase(), DRAWN[o.name].ar] : [])], all = `${names.join(" ")} ${e.tags}`.toLowerCase().split(/[\s_-]+/);
    if (!w.every((x) => all.some((y) => y.startsWith(x)))) continue;
    out.push([e.codes.includes(q) || e.label === q ? 0 : names.some((x) => x.startsWith(q)) ? 1 : names.some((x) => x.toLowerCase().split(/[\s_-]+/).some((y) => y.startsWith(w[0]))) ? 2 : 3, out.length, e, own.has(e.hex) ? 0 : 1, Math.min(99, ...names.filter((x) => x.toLowerCase().startsWith(q)).map((x) => x.length))]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[3] - b[3] || a[4] - b[4] || a[1] - b[1]).slice(0, max).map((x) => x[2]);
}
export const byCode = (code) => index?.list.find((e) => e.codes.includes(code.toLowerCase()));
const SIGNSET = Object.keys(TYPED).sort((a, b) => b.length - a.length), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TYPED_RE = new RegExp(`(^|\\s)(${SIGNSET.map(esc).join("|")})(?=\\s|$)`, "g");
/** ":)" and ":fire:" in a finished text → emoji */
export const typed = (text) => text.replace(TYPED_RE, (_, s, x) => s + TYPED[x]).replace(/(^|\s):([a-z0-9_+-]{2,}):(?=[\s.,!?]|$)/gi, (m, s, c) => { const e = byCode(c); return e ? s + e.char : m; });
