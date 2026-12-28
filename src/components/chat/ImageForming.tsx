import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { moderateScale, scale } from "react-native-size-matters";
import { Text } from "../ui/AppText";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { enterUp } from "../../lib/motion";

// Shown in the conversation while Quark creates (or edits) a picture or a
// video — the same as the website: brand colours drifting and focusing under
// a soft scan, the time so far, and a progress line that eases toward the end
// without ever claiming to be done. The real picture replaces it and fades in.

let blobSeq = 0;

/** a soft round light (radial fade, so it needs no blur) drifting slowly */
function Blob({ color, size, x, y, dx, dy, ms }: { color: string; size: number; x: number; y: number; dx: number; dy: number; ms: number }) {
  const [id] = useState(() => `qf${++blobSeq}`);
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true);
  }, [ms, p]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: p.value * dx }, { translateY: p.value * dy }, { scale: 1 + p.value * 0.2 }],
  }));
  const box = size * 1.6;
  return (
    <Animated.View style={[styles.blob, { width: box, height: box, left: x - size * 0.3, top: y - size * 0.3 }, style]}>
      <Svg width={box} height={box}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.95} />
            <Stop offset="0.55" stopColor={color} stopOpacity={0.45} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={box / 2} cy={box / 2} r={box / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

export default function ImageForming({ kind = "image" }: { kind?: "image" | "video" }) {
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const [secs, setSecs] = useState(0);
  const W = kind === "video" ? scale(280) : scale(250);
  const H = kind === "video" ? Math.round((W * 9) / 16) : W;

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setSecs(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, []);
  // eases toward ~92% over ~30s
  const progress = Math.min(92, 92 * (1 - Math.exp(-secs / 11)));

  const scan = useSharedValue(0);
  useEffect(() => {
    scan.value = withRepeat(
      withSequence(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }), withTiming(0, { duration: 0 })),
      -1
    );
  }, [scan]);
  const scanStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -H * 0.3 + scan.value * H * 1.3 }] }));

  const label = kind === "video" ? t("media_forming_video") : t("media_forming_image");

  return (
    <Animated.View entering={enterUp()} style={[styles.card, { width: W, height: H }]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <Blob color="#0066FF" size={W * 0.62} x={W * 0.02} y={H * 0.0} dx={W * 0.16} dy={H * 0.12} ms={5200} />
      <Blob color="#8A00FF" size={W * 0.58} x={W * 0.42} y={H * 0.16} dx={-W * 0.18} dy={H * 0.1} ms={6100} />
      <Blob color="#FF00B8" size={W * 0.56} x={W * 0.16} y={H * 0.44} dx={W * 0.12} dy={-H * 0.16} ms={4700} />
      <Blob color="#00E5FF" size={W * 0.34} x={W * 0.6} y={H * 0.58} dx={-W * 0.1} dy={-H * 0.1} ms={3900} />
      <View style={[StyleSheet.absoluteFill, styles.veil]} pointerEvents="none" />
      <Animated.View style={[styles.scan, { height: H * 0.3 }, scanStyle]} pointerEvents="none" />

      <View style={styles.footer}>
        <View style={styles.row}>
          <Feather name={kind === "video" ? "film" : "image"} size={moderateScale(13)} color="rgba(255,255,255,0.92)" />
          <Text style={[styles.label, { fontFamily: fontSemibold }]} numberOfLines={1}>
            {label}
          </Text>
          <Text style={[styles.time, { fontFamily: fontRegular }]}>{secs}s</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.bar, { width: `${progress}%` }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: moderateScale(18),
    backgroundColor: "#0b0b10",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.08)",
    marginBottom: moderateScale(8),
  },
  blob: { position: "absolute", opacity: 0.85 },
  veil: { backgroundColor: "rgba(11,11,16,0.18)" },
  scan: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  footer: { position: "absolute", left: 12, right: 12, bottom: 12, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 7 },
  label: { flex: 1, color: "rgba(255,255,255,0.95)", fontSize: moderateScale(12.5) },
  time: { color: "rgba(255,255,255,0.6)", fontSize: moderateScale(11.5), fontVariant: ["tabular-nums"] },
  track: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.16)", overflow: "hidden" },
  bar: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.9)" },
});
