// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
/**
 * OpenQCore emoji in the mobile app.
 *
 * <Emoji char="🔥" size={32} power={1} play />        one emoji; a tap plays it again
 * <EmojiText text={message} style={styles.text} />   a message with its emoji alive; only emoji: large
 * <EmojiKeyboard onPick={(text) => …} />             every emoji; a long press picks a stronger one
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, type LayoutChangeEvent, Pressable, type StyleProp, StyleSheet, Text, TextInput, type TextStyle, View, type ViewStyle } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { atStep, entry, find, frame, getIndex, labelOf, loadIndex, onlyEmoji, parse, powerOf, search, setLoader, stepOf, typed, withTone, words, type IndexEntry } from "./core/registry.js";
import { voiceOf } from "./core/voices.js";
import { FILES } from "./files";
import { SOUNDS } from "./sounds";
import { toElements } from "./svg";

export { atStep, onlyEmoji, parse, typed, withTone } from "./core/registry.js";
setLoader((path) => FILES[path]());

// ── voice ── the app's own player is used, so the library asks for none
let player: ((sound: number) => void) | null = null, soundOn = true;
/** setEmojiPlayer((file) => { const p = createAudioPlayer(file); p.play(); }) with expo-audio */
export const setEmojiPlayer = (play: (sound: number) => void) => { player = play; };
export const setEmojiSound = (on: boolean) => { soundOn = on; };
/** Call it as a message or a reaction goes out: its first emoji is heard. An emoji makes a sound at no other moment. Returns true if there was one to hear. */
export const sent = (text: string): boolean => { const x = parse(text).find((y) => typeof y !== "string"); if (!x || typeof x === "string" || !soundOn || !player) return false; find(x.char).then((e) => { const s = e && SOUNDS[voiceOf(e)]; if (s) player?.(x.power > 0.7 ? s[1] : s[0]); }, () => {}); return true; };

const FPS = 30;
let seq = 0;

export interface EmojiProps { char: string; size?: number; power?: number; /** moves once when it appears */ play?: boolean; /** keeps moving */ loop?: boolean; tap?: boolean; style?: StyleProp<ViewStyle> }

export const Emoji = memo(function Emoji({ char, size = 28, power, play = false, loop = false, tap = true, style }: EmojiProps) {
  const calm = useReducedMotion(), id = useRef(`oqe${++seq}`).current, p = power ?? powerOf(char);
  const [e, setE] = useState(() => entry(char)), [t, setT] = useState(0), raf = useRef(0);
  useEffect(() => { let on = true; setE(entry(char)); if (!entry(char)) find(char).then((x) => { if (on) setE(x); }, () => {}); return () => { on = false; }; }, [char]);
  const run = useCallback(() => {
    if (!e || calm) return; cancelAnimationFrame(raf.current); let t0 = 0, last = 0;
    const step = (now: number) => { if (!t0) t0 = now; const k = (now - t0) / e.dur; if (k >= 1 && !loop) { setT(0); return; } raf.current = requestAnimationFrame(step); if (now - last < 1000 / FPS - 2) return; last = now; setT(k % 1); };
    raf.current = requestAnimationFrame(step);
  }, [e, calm, loop]);
  useEffect(() => { if (play || loop) run(); return () => cancelAnimationFrame(raf.current); }, [play, loop, run]);
  const kids = useMemo(() => e ? toElements(frame(e, t, p, id).svg) : null, [e, t, p, id]);
  const art = kids ? <Svg width={size} height={size} viewBox={e?.kind === "own" ? "7 9 86 86" : "0 0 100 100"} style={{ overflow: "visible" }} pointerEvents="none">{kids}</Svg> : <Text style={{ fontSize: size * 0.78, lineHeight: size }} allowFontScaling={false}>{char}</Text>;
  if (!tap) return <View style={style} accessible accessibilityRole="image" accessibilityLabel={labelOf(char) || char}>{art}</View>;
  return <Pressable style={style} onPress={run} accessibilityRole="image" accessibilityLabel={labelOf(char) || char}>{art}</Pressable>;
});

/** A piece of text with its emoji alive, to put inside a <Text>. Long runs of emoji stay the phone's own, to keep scrolling smooth. */
export function inline(text: string, fontSize: number, play = false) {
  const parts = parse(text), n = parts.filter((x) => typeof x !== "string").length; if (!n || n > 24) return text;
  const size = Math.round(fontSize * 1.4), style = { width: size, height: size, transform: [{ translateY: size * 0.2 }] };
  return parts.map((x, i) => typeof x === "string" ? x : <Emoji key={i} char={x.char} power={x.power} play={play && n <= 8} size={size} style={style} />);
}

export const EmojiText = memo(function EmojiText({ text, style, jumbo = true, play = false }: { text: string; style?: StyleProp<TextStyle>; jumbo?: boolean; play?: boolean }) {
  const parts = useMemo(() => parse(text), [text]), k = jumbo ? onlyEmoji(text) : 0, base = StyleSheet.flatten(style)?.fontSize ?? 16;
  if (k > 0 && k <= 3) return <View style={{ flexDirection: "row", gap: 4 }}>{parts.map((x, i) => typeof x === "string" ? null : <Emoji key={i} char={x.char} power={x.power} play={play} size={[0, 84, 64, 50][k]} />)}</View>;
  return <Text style={style}>{inline(text, base, play)}</Text>;
});

const TABS = ["🙂", "🐱", "🍕", "⚽", "🚀", "💡", "❤️", "🏁"];
type Row = { key: string; title?: string; tab: number; items?: IndexEntry[] };

/**
 * recent       what was used last, shown first       onDelete     a key that deletes the last character of the box
 * onSearching  the search box has the phone's keyboard, so the panel can give it room
 * Fits any width: the number of columns follows the space it gets, on phones and tablets.
 */
export function EmojiKeyboard({ onPick, onDelete, onSearching, recent, tone = 0, dark = true, placeholder = "Search emoji", style }: { onPick: (text: string, info: { char: string; step: number }) => void; onDelete?: () => void; onSearching?: (on: boolean) => void; recent?: string[]; tone?: number; dark?: boolean; placeholder?: string; style?: StyleProp<ViewStyle> }) {
  const [ready, setReady] = useState(!!getIndex()), [q, setQ] = useState(""), [width, setWidth] = useState(0), [held, setHeld] = useState<{ char: string; p: number } | null>(null);
  const list = useRef<FlatList<Row>>(null), timer = useRef<ReturnType<typeof setInterval> | null>(null), since = useRef(0);
  const c = dark ? { bg: "#17151f", fg: "#f4f2f9", dim: "#a29db3", soft: "#ffffff14" } : { bg: "#ffffff", fg: "#1b1826", dim: "#6b6579", soft: "#1b18260f" };
  useEffect(() => { loadIndex().then(() => setReady(true), () => {}); return () => { if (timer.current) clearInterval(timer.current); }; }, []);
  const n = Math.max(6, Math.floor((width - 12) / 46)), cell = width ? (width - 12) / n : 46;
  const rows = useMemo<Row[]>(() => {
    const d = getIndex(); if (!ready || !d || !width) return []; const out: Row[] = [];
    const cut = (items: IndexEntry[], tab: number) => { for (let i = 0; i < items.length; i += n) out.push({ key: `${tab}-${i}`, tab, items: items.slice(i, i + n) }); };
    if (q.trim()) cut(search(q, 90), -1); else { const last = (recent ?? []).map((x) => d.list.find((e) => e.char === x)).filter((e): e is IndexEntry => !!e).slice(0, n * 2); if (last.length) { out.push({ key: "tr", title: "Recent", tab: -2 }); cut(last, -2); } d.tabs.forEach((title, tab) => { out.push({ key: `t${tab}`, title, tab }); cut(d.list.filter((e) => e.tab === tab), tab); }); }
    return out;
  }, [ready, q, n, width, recent]), now = useRef(rows);
  useEffect(() => { now.current = rows; }, [rows]);
  const offsets = useMemo(() => { const o: number[] = []; let y = 0; for (const r of rows) { o.push(y); y += r.title ? 34 : cell; } return o; }, [rows, cell]);
  const reached = (base: number) => Math.min(1, base + (1 - base) * Math.max(0, (Date.now() - since.current) / 900));
  const begin = (char: string) => { const base = powerOf(char); since.current = Date.now(); setHeld({ char, p: base }); timer.current = setInterval(() => setHeld({ char, p: reached(base) }), 50); };
  const end = (char: string) => { if (timer.current) clearInterval(timer.current); timer.current = null; if (!held) return; const p = reached(powerOf(char)), step = stepOf(p); setHeld(null); onPick(atStep(char, step), { char, step }); };
  const pick = (char: string) => onPick(char, { char, step: 1 });
  return (
    <View style={[{ backgroundColor: c.bg, flex: 1 }, style]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: "row", alignItems: "center", margin: 10, marginBottom: 4, gap: 8 }}>
      <TextInput value={q} onChangeText={setQ} onFocus={() => onSearching?.(true)} onBlur={() => onSearching?.(false)} placeholder={placeholder} placeholderTextColor={c.dim} autoCorrect={false} style={{ flex: 1, minWidth: 0, height: 42, borderRadius: 14, paddingHorizontal: 14, fontSize: 16, color: c.fg, backgroundColor: c.soft }} />
      {onDelete && <Pressable onPress={onDelete} accessibilityRole="button" accessibilityLabel="Delete" style={({ pressed }) => ({ width: 46, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.soft, opacity: pressed ? 0.6 : 1 })}>
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={c.fg} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><Path d="M8.6 5.2H20a1.6 1.6 0 0 1 1.6 1.6v10.4a1.6 1.6 0 0 1-1.6 1.6H8.6L2.4 12zM12 9.4l5.2 5.2M17.2 9.4L12 14.6" /></Svg>
      </Pressable>}
      </View>
      <View style={{ flexDirection: "row", paddingHorizontal: 6 }}>
        {TABS.map((t, i) => <Pressable key={t} style={{ flex: 1, height: 42, alignItems: "center", justifyContent: "center" }} accessibilityRole="tab" accessibilityLabel={getIndex()?.tabs[i]} onPress={() => { setQ(""); setTimeout(() => { const at = now.current.findIndex((r) => r.title && r.tab === i); if (at >= 0) list.current?.scrollToIndex({ index: at, animated: false }); }, q ? 80 : 0); }}><Emoji char={t} size={25} tap={false} /></Pressable>)}
      </View>
      <FlatList ref={list} data={rows} keyExtractor={(r) => r.key} keyboardShouldPersistTaps="handled" initialNumToRender={9} windowSize={5} maxToRenderPerBatch={4} removeClippedSubviews getItemLayout={(_, index) => ({ index, offset: offsets[index] ?? 0, length: rows[index]?.title ? 34 : cell })} contentContainerStyle={{ paddingHorizontal: 6 }}
        renderItem={({ item }) => item.title ? <Text style={{ height: 34, paddingTop: 10, paddingHorizontal: 6, color: c.dim, fontSize: 13 }}>{item.title}</Text> : (
          <View style={{ flexDirection: "row", height: cell }}>{item.items?.map((e) => { const char = tone && e.toned ? withTone(e.char, tone) : e.char; return (
            <Pressable key={e.hex} style={{ width: cell, height: cell, alignItems: "center", justifyContent: "center" }} accessibilityRole="button" accessibilityLabel={e.label} delayLongPress={260} onPress={() => pick(char)} onLongPress={() => begin(char)} onPressOut={() => end(char)}><Emoji char={char} size={Math.round(cell * 0.76)} tap={false} /></Pressable>); })}</View>)} />
      {held && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        <View style={{ width: 168, paddingVertical: 18, borderRadius: 28, alignItems: "center", gap: 10, backgroundColor: c.bg, borderWidth: 1, borderColor: c.soft, elevation: 12, shadowColor: "#000", shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } }}>
          <Emoji char={held.char} power={held.p} size={Math.round(78 + 30 * held.p)} loop tap={false} />
          <View style={{ flexDirection: "row", gap: 6 }}>{[1, 2, 3].map((i) => <View key={i} style={{ width: 24, height: 5, borderRadius: 3, backgroundColor: i <= stepOf(held.p) ? "#ff7d5c" : c.soft }} />)}</View>
          <Text style={{ color: c.fg, fontSize: 13 }}>{words(held.char, held.p) || labelOf(held.char)}</Text>
        </View>
      </View>}
    </View>
  );
}
