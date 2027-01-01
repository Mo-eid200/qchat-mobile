import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { QLight } from "./QLight";
import { CHAT_GLYPHS, CHAT_RATIO, Q_BOX, Q_GOLD, Q_GOLD_DEEP, Q_PATH } from "./QMark";

// The QChat wordmark, the same as the website's (AppSwitcher.tsx QChatMark):
// a gold Q with a soft gold glow that breathes every 2.6 s, and "Chat"
// beside it on one baseline. Every few seconds a light runs round the Q,
// the same one as in the opening. Drawn as shapes, like the opening and the side
// tab, so it looks the same on every phone: no mask, no waiting for a font,
// and the phone's text size can't push a letter out of its box.
// `size` is the Q's font size; `glow` turns the glow and the light on.

/** the wordmark's height and where its letters stand, in ems of the Q */
const BOX_H = 1.45;
const BASELINE = 1.1;

export function GoldQLogo({
  size = 26,
  chatColor = "rgba(255,255,255,0.9)",
  glow = true,
  onLight = false,
}: {
  size?: number;
  chatColor?: string;
  glow?: boolean;
  onLight?: boolean;
}) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (!glow) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System }),
      -1,
      true
    );
  }, [glow, pulse]);

  const calm = useReducedMotion();
  const light = useSharedValue(0);
  useEffect(() => {
    if (!glow || calm) return;
    light.value = withDelay(
      900,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.cubic) }),
          // rests before it goes round again
          withDelay(1500, withTiming(1, { duration: 0 }))
        ),
        -1
      )
    );
    return () => cancelAnimation(light);
  }, [glow, calm, light]);
  const haloStyle = useAnimatedStyle(() => ({ opacity: 0.6 + pulse.value * 0.4 }));

  const [top, mid, low] = onLight ? Q_GOLD_DEEP : Q_GOLD;
  const id = onLight ? "qlogo-light" : "qlogo-dark";

  // the letters, left to right, in the font's units (1000 to the em)
  let x = Q_BOX.x + Q_BOX.w + 22;
  const letters = CHAT_GLYPHS.map((c) => {
    const at = x;
    x += c.width * CHAT_RATIO;
    return { ...c, at };
  });
  const units = x - Q_BOX.x;

  const h = Math.round(size * BOX_H);
  const k = size / 1000;
  const halo = size * 1.9;
  const qMidX = (Q_BOX.w / 2) * k;
  const qMidY = BASELINE * size + (Q_BOX.y + Q_BOX.h / 2) * k;

  return (
    <View style={{ width: units * k, height: h }} accessible accessibilityRole="header" accessibilityLabel="QChat">
      {glow && (
        <Animated.View
          pointerEvents="none"
          style={[styles.over, { left: qMidX - halo / 2, top: qMidY - halo / 2, width: halo, height: halo }, haloStyle]}
        >
          <Svg width={halo} height={halo}>
            <Defs>
              <RadialGradient id="qlogo-halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#ffaa32" stopOpacity={0.36} />
                <Stop offset="0.5" stopColor="#ffaa32" stopOpacity={0.15} />
                <Stop offset="1" stopColor="#ffaa32" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={halo / 2} cy={halo / 2} r={halo / 2} fill="url(#qlogo-halo)" />
          </Svg>
        </Animated.View>
      )}
      <Svg width={units * k} height={h} viewBox={`${Q_BOX.x} ${-BASELINE * 1000} ${units} ${h / k}`}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="0.9" stopColor={low} />
          </LinearGradient>
        </Defs>
        <Path d={Q_PATH} fill={`url(#${id})`} />
        {letters.map((c) => (
          <G key={c.char} transform={`translate(${c.at} 0) scale(${CHAT_RATIO})`}>
            <Path d={c.d} fill={chatColor} />
          </G>
        ))}
      </Svg>
      {glow && !calm && (
        <View pointerEvents="none" style={[styles.over, { left: 0, top: BASELINE * size + Q_BOX.y * k }]}>
          <QLight p={light} height={Q_BOX.h * k} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  over: { position: "absolute" },
});
