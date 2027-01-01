import { useEffect, useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";
import { CHAT_GLYPHS, Q_BOX, Q_PATH, QMark } from "./QMark";

// =====================================================================
// The opening. The phone's launch picture is the gold Q alone; this starts
// from that exact letter, size and place, so nothing jumps. A light runs
// once round the bowl of the Q and leaves through its tail, the gold warms
// up, and "Chat" comes out from behind it: QChat.
// =====================================================================

/** how long the whole opening takes, in ms */
export const OPENING_MS = 2150;

/** the launch picture draws the Q at this font size (see splash-icon.png) */
const START_EM = 150;
/** "Chat" is set a little smaller than the Q, as in the header's wordmark */
const CHAT_RATIO = 0.86;
const GAP = 22;

const LIGHT_AT = 180;
const LIGHT_MS = 900;
const WORD_AT = 880;
const WORD_MS = 720;
const GLIDE = Easing.bezierFn(0.65, 0, 0.15, 1);
const SETTLE = Easing.bezier(0.16, 1, 0.3, 1);

// the line the light follows: down the middle of the bowl, once round from
// the lower right, then out along the tail
const LIGHT_PATH =
  "M300 -18 C170 -50 122 -180 122 -350 C122 -550 220 -682 377 -682 C534 -682 630 -550 630 -350 C630 -150 540 -18 377 -18 C300 -18 230 20 190 64 C330 40 470 90 590 150 C660 176 720 150 774 104";
const LIGHT_LEN = 2645;
const TAIL = 760;

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Comet({ p, length, width, color, opacity }: { p: SharedValue<number>; length: number; width: number; color: string; opacity: number }) {
  const props = useAnimatedProps(() => ({
    // the head of every layer is at the same point; longer layers trail behind
    strokeDashoffset: length - p.value * (LIGHT_LEN + TAIL),
    strokeOpacity: opacity * interpolate(p.value, [0, 0.08, 0.86, 1], [0, 1, 1, 0]),
  }));
  return (
    <AnimatedPath
      animatedProps={props}
      d={LIGHT_PATH}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={[length, LIGHT_LEN * 2]}
    />
  );
}

function Letter({ d, x, width, em, baseline, index, word }: { d: string; x: number; width: number; em: number; baseline: number; index: number; word: SharedValue<number> }) {
  const k = em / 1000;
  const h = 800 * k;
  const style = useAnimatedStyle(() => {
    // each letter leaves a moment after the one before it
    const from = 0.38 + index * 0.085;
    const t = interpolate(word.value, [from, from + 0.36], [0, 1], "clamp");
    return { opacity: t, transform: [{ translateX: (1 - t) * -em * 0.3 }] };
  });
  return (
    <Animated.View style={[{ position: "absolute", left: x, top: baseline - 770 * k, width: width * k, height: h }, style]}>
      <Svg width={width * k} height={h} viewBox={`0 -770 ${width} 800`}>
        <Path d={d} fill="#f4f1ea" />
      </Svg>
    </Animated.View>
  );
}

export default function QOpening() {
  const { width: W, height: H } = useWindowDimensions();
  const calm = useReducedMotion();
  const light = useSharedValue(0);
  const warm = useSharedValue(0);
  const word = useSharedValue(calm ? 1 : 0);

  useEffect(() => {
    if (calm) {
      warm.value = withTiming(0.8, { duration: 400 });
      return;
    }
    // once; then again now and then, only if the app is still getting ready
    light.value = withDelay(
      LIGHT_AT,
      withSequence(
        withTiming(1, { duration: LIGHT_MS, easing: Easing.bezier(0.5, 0, 0.3, 1) }),
        withRepeat(withSequence(withTiming(0, { duration: 0 }), withDelay(1300, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.cubic) }))), -1)
      )
    );
    warm.value = withDelay(
      LIGHT_AT + 250,
      withSequence(
        withTiming(1, { duration: 700, easing: SETTLE }),
        withRepeat(withTiming(0.72, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true)
      )
    );
    word.value = withDelay(WORD_AT, withTiming(1, { duration: WORD_MS + 260, easing: Easing.linear }));
  }, [calm, light, warm, word]);

  // where everything ends up: the word, centred, at a size the screen can hold
  const g = useMemo(() => {
    const chatUnits = CHAT_GLYPHS.reduce((n, c) => n + c.width, 0) * CHAT_RATIO;
    const wordUnits = Q_BOX.w + GAP + chatUnits;
    const em = Math.min((Math.min(W * 0.72, 380) / wordUnits) * 1000, START_EM);
    const k = em / 1000;
    const left = (W - wordUnits * k) / 2;
    const midY = Q_BOX.y + Q_BOX.h / 2;
    const baseline = H / 2 - midY * k; // the Q stays on the middle of the screen
    let x = left + (Q_BOX.w + GAP) * k;
    const letters = CHAT_GLYPHS.map((c) => {
      const at = x;
      x += c.width * CHAT_RATIO * k;
      return { ...c, x: at };
    });
    return { em, baseline, letters, scale: em / START_EM, shift: left + (Q_BOX.w * k) / 2 - W / 2 };
  }, [W, H]);

  const qh = (Q_BOX.h * START_EM) / 1000;
  const qw = (Q_BOX.w * START_EM) / 1000;
  const glow = START_EM * 3.4;

  const qStyle = useAnimatedStyle(() => {
    const t = GLIDE(interpolate(word.value, [0, 0.74], [0, 1], "clamp"));
    return { transform: [{ translateX: g.shift * t }, { scale: 1 + (g.scale - 1) * t }] };
  }, [g]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: warm.value, transform: [{ scale: 0.7 + warm.value * 0.3 }] }));

  return (
    <View style={styles.root} accessible accessibilityRole="header" accessibilityLabel="QChat">
      {g.letters.map((c, i) => (
        <Letter key={c.char} d={c.d} x={c.x} width={c.width} em={g.em * CHAT_RATIO} baseline={g.baseline} index={i} word={word} />
      ))}

      <Animated.View style={[{ position: "absolute", left: (W - qw) / 2, top: (H - qh) / 2, width: qw, height: qh }, qStyle]}>
        <Animated.View style={[{ position: "absolute", left: (qw - glow) / 2, top: (qh - glow) / 2 }, glowStyle]} pointerEvents="none">
          <Svg width={glow} height={glow}>
            <Defs>
              <RadialGradient id="q-warm" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#f5b041" stopOpacity={0.34} />
                <Stop offset="0.45" stopColor="#c8891f" stopOpacity={0.12} />
                <Stop offset="1" stopColor="#c8891f" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={glow / 2} cy={glow / 2} r={glow / 2} fill="url(#q-warm)" />
          </Svg>
        </Animated.View>

        <QMark size={qh} />

        {!calm && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width={qw} height={qh} viewBox={`${Q_BOX.x} ${Q_BOX.y} ${Q_BOX.w} ${Q_BOX.h}`}>
              <Defs>
                <ClipPath id="q-shape">
                  <Path d={Q_PATH} />
                </ClipPath>
              </Defs>
              {/* the light stays inside the gold */}
              <G clipPath="url(#q-shape)">
                <Comet p={light} length={TAIL} width={170} color="#fff0c4" opacity={0.3} />
                <Comet p={light} length={500} width={96} color="#fff6dc" opacity={0.5} />
                <Comet p={light} length={250} width={40} color="#ffffff" opacity={1} />
              </G>
            </Svg>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#0a0a0b", overflow: "hidden" },
});
