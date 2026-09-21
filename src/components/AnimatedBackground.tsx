import { BlurView } from "expo-blur";
import React, { useEffect } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useColors } from "../constants/colors";
import { useTheme } from "../context/ThemeContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

function Blob({
  color,
  size,
  startX,
  startY,
  driftDuration,
  pulseDuration,
  pulseAmount,
}: {
  color: string;
  size: number;
  startX: number;
  startY: number;
  driftDuration: number;
  pulseDuration: number;
  pulseAmount: number;
}) {
  const drift = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    drift.value = withRepeat(
      withTiming(1, { duration: driftDuration, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    pulse.value = withRepeat(
      withTiming(1, { duration: pulseDuration, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, []);

  const style = useAnimatedStyle(() => {
    const dx = (drift.value - 0.5) * 70;
    const dy = (drift.value - 0.5) * 50;
    const pulseScale = 1 + pulse.value * pulseAmount;
    return { transform: [{ translateX: dx }, { translateY: dy }, { scale: pulseScale }] };
  });

  return (
    <Animated.View
      style={[
        styles.blob,
        { backgroundColor: color, width: size, height: size, borderRadius: size / 2, left: startX, top: startY },
        style,
      ]}
    />
  );
}

// 🔧 الدايرتين الزرقاوين (1 و4) بقوا مشتقين من colors.accentBlue --
// لون التمييز المختار من المستخدم فعليًا، مش أزرق ثابت. البرتقالي
// والدهبي فضلوا مربوطين بـ colors.accentOrange/accentGold (هوية
// البراند الثابتة) عشان يفضل فيه لون تمييز واضح للتطبيق نفسه بغض
// النظر عن اختيار المستخدم.
export default function AnimatedBackground() {
  const colors = useColors();
  const { scheme } = useTheme();

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Blob
        color={`${colors.accentBlue}29`}
        size={SCREEN_W * 0.9}
        startX={-SCREEN_W * 0.3}
        startY={-SCREEN_H * 0.08}
        driftDuration={9000}
        pulseDuration={6000}
        pulseAmount={0.16}
      />
      <Blob
        color={`${colors.accentOrange}21`}
        size={SCREEN_W * 0.7}
        startX={SCREEN_W * 0.4}
        startY={SCREEN_H * 0.35}
        driftDuration={11500}
        pulseDuration={7400}
        pulseAmount={0.14}
      />
      <Blob
        color={`${colors.accentGold}1A`}
        size={SCREEN_W * 0.6}
        startX={-SCREEN_W * 0.1}
        startY={SCREEN_H * 0.58}
        driftDuration={13000}
        pulseDuration={8600}
        pulseAmount={0.15}
      />
      <Blob
        color={`${colors.accentBlue}24`}
        size={SCREEN_W * 0.55}
        startX={SCREEN_W * 0.05}
        startY={-SCREEN_H * 0.02}
        driftDuration={10200}
        pulseDuration={5200}
        pulseAmount={0.18}
      />
      <BlurView intensity={70} tint={scheme === "light" ? "light" : "dark"} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden" },
  blob: { position: "absolute" },
});
