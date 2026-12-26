import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// The usage ring in the header. Free: one segment per daily message that
// goes dark as it's used. Paid: a smooth ring that empties with the monthly
// Q-Power left. Brand gradient while there's room, amber when low, red when out.
export default function UsageRing({
  left,
  state,
  segments = 0,
  onPress,
  label,
  value,
}: {
  left: number;
  state: "ok" | "low" | "out";
  segments?: number;
  onPress?: () => void;
  label: string;
  /** the figure in the middle: messages left (free) or "73%" (paid) */
  value?: string;
}) {
  const colors = useColors();
  const size = moderateScale(value ? 32 : 26);
  const stroke = moderateScale(value ? 2.6 : 3);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(left, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [left]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - progress.value) }));
  const tint = state === "out" ? "#FF3B30" : state === "low" ? "#FFB020" : "url(#qring)";
  const track = `${colors.textPrimary}1F`;

  // free: segments with small gaps
  const gap = segments > 1 ? moderateScale(5) : 0;
  const seg = segments > 0 ? c / segments : 0;
  const filled = segments > 0 ? Math.round(left * segments) : 0;

  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={styles.btn}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Defs>
            <LinearGradient id="qring" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#00E5FF" />
              <Stop offset="0.35" stopColor="#0066FF" />
              <Stop offset="0.65" stopColor="#8A00FF" />
              <Stop offset="1" stopColor="#FF00B8" />
            </LinearGradient>
          </Defs>
          {segments > 0 ? (
            Array.from({ length: segments }).map((_, i) => (
              <Circle
                key={i}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={i < filled ? tint : track}
                strokeWidth={stroke}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${Math.max(0.1, seg - gap)} ${c}`}
                strokeDashoffset={-i * seg}
              />
            ))
          ) : (
            <>
              <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
              <AnimatedCircle
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={tint}
                strokeWidth={stroke}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${c} ${c}`}
                animatedProps={animatedProps}
              />
            </>
          )}
        </Svg>
        {value ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={styles.center}>
              <Text
                style={[
                  styles.value,
                  {
                    color: state === "out" ? "#FF3B30" : state === "low" ? "#FFB020" : colors.textPrimary,
                    fontSize: moderateScale(value.length >= 4 ? 8 : value.length === 3 ? 9 : 11.5),
                  },
                ]}
                maxFontSizeMultiplier={1}
                numberOfLines={1}
              >
                {value}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: moderateScale(38), height: moderateScale(38), alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  value: { fontWeight: "700", letterSpacing: -0.3, includeFontPadding: false, textAlign: "center" },
});
