import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

// The QChat wordmark, the same as the website's (AppSwitcher.tsx QChatMark):
// a gold Q (gradient #fff3d6 → #f5c563 → #c8891f) with a soft gold glow
// that breathes every 2.6 s, and "Chat" beside it on one baseline.
// `size` is the Q's size; `glow` turns the breathing glow on.

const GOLD = ["#fff3d6", "#f5c563", "#c8891f"] as const;
/** on a light background: the same gold, deeper, so the top of the Q shows */
const GOLD_DEEP = ["#e9b04a", "#cf8f1e", "#9a6108"] as const;

export function GoldQ({ size = 26, glow = true, onLight = false }: { size?: number; glow?: boolean; onLight?: boolean }) {
  // a serif Q needs ~1.45× its size to show its tail without clipping
  const boxH = Math.round(size * 1.45);
  const boxW = Math.round(size * 0.86);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!glow) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.ease), reduceMotion: ReduceMotion.System }),
      -1,
      true
    );
  }, [glow, pulse]);

  const haloStyle = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.45 }));

  return (
    <View style={{ width: boxW, height: boxH }}>
      {glow && (
        // the glow: the same Q, blurred gold, behind the gradient letter
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, haloStyle]}>
          <Text
            style={[
              styles.q,
              {
                fontSize: size,
                lineHeight: boxH,
                width: boxW,
                color: "rgba(255,186,74,0.55)",
                textShadowColor: "rgba(255,170,50,0.95)",
                textShadowRadius: Math.max(8, size * 0.45),
              },
            ]}
          >
            Q
          </Text>
        </Animated.View>
      )}
      <MaskedView
        style={{ width: boxW, height: boxH }}
        maskElement={<Text style={[styles.q, { fontSize: size, lineHeight: boxH, width: boxW, color: "#000" }]}>Q</Text>}
      >
        <LinearGradient colors={onLight ? GOLD_DEEP : GOLD} start={{ x: 0, y: 0.1 }} end={{ x: 0, y: 0.85 }} style={{ width: boxW, height: boxH }} />
      </MaskedView>
    </View>
  );
}

export function GoldQLogo({
  size = 26,
  chatColor = "rgba(255,255,255,0.9)",
  gap,
  glow = true,
  onLight = false,
}: {
  size?: number;
  chatColor?: string;
  gap?: number;
  glow?: boolean;
  onLight?: boolean;
}) {
  const boxH = Math.round(size * 1.45);
  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="QChat">
      <GoldQ size={size} glow={glow} onLight={onLight} />
      <Text
        style={[
          styles.chat,
          {
            fontSize: Math.round(size * 0.86),
            lineHeight: boxH,
            color: chatColor,
            marginLeft: gap ?? Math.max(1, Math.round(size * 0.02)),
          },
        ]}
      >
        Chat
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
  q: { fontFamily: "PTSerif_700Bold", letterSpacing: -0.5, textAlign: "center" },
  chat: { fontFamily: "PTSerif_400Regular", letterSpacing: -0.3 },
});
