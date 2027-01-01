import React, { useEffect, useRef } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@/components/ink";
import type { TranslationKey } from "../i18n";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";

type OrbState = "listening" | "processing" | "speaking";

type Props = {
  isRecording: boolean;
  isProcessing: boolean;
  isSpeaking: boolean;
  voiceStage?: string | null;
  voiceDetail?: string;
  // ✅ Live 0..1 mic volume level (from expo-audio's metering, see
  // useVoiceChat.ts) — drives the ring's real-time pulse while
  // recording, same as the web's AnalyserNode-based level.
  micLevel?: number;
  onCancel: () => void;
  onSend: () => void;
  onStopSpeaking: () => void;
};

/** the stages the server reports, as texts in the app's language */
const STAGE_KEY: Record<string, TranslationKey> = {
  thinking: "ai_stage_thinking",
  searching: "ai_stage_searching",
  analyzing: "ai_stage_analyzing",
  generating: "ai_stage_generating",
  writing: "ai_stage_writing",
};

const THEME: Record<OrbState, { from: string; to: string; ring: string; glow: string }> = {
  listening: { from: "#818cf8", to: "#6366f1", ring: "rgba(129,140,248,0.35)", glow: "rgba(99,102,241,0.45)" },
  processing: { from: "#818cf8", to: "#6366f1", ring: "rgba(129,140,248,0.25)", glow: "rgba(99,102,241,0.35)" },
  speaking: { from: "#34d399", to: "#10b981", ring: "rgba(52,211,153,0.35)", glow: "rgba(16,185,129,0.45)" },
};

// ✅ Glass-morphism pill control — matches the web's GlassButton
// exactly (blur + translucent border), using expo-blur for the
// native glass effect instead of CSS backdrop-filter.
function GlassButton({
  onPress,
  danger,
  children,
}: {
  onPress: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable onPress={onPress} style={styles.glassButtonWrap}>
      <BlurView
        intensity={30}
        tint="light"
        style={[
          styles.glassButton,
          { borderColor: "rgba(255,255,255,0.14)" },
        ]}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 22,
              backgroundColor: danger ? "rgba(248,113,113,0.14)" : "rgba(255,255,255,0.10)",
            },
          ]}
        />
        {children}
      </BlurView>
    </Pressable>
  );
}

// ✅ Full-screen recording overlay — mirrors ChatQXT web's
// VoiceOrbOverlay.tsx (app/qxt-chat/components/VoiceOrbOverlay.tsx)
// pixel-for-pixel in spirit: glass backdrop, pulsing glow ring sized
// by live mic level while recording / a gentle idle breathing pulse
// otherwise, a spinning ring while processing, color shifts to green
// while speaking, and the same three contextual glass-pill controls.
export function VoiceOrbOverlay({
  isRecording,
  isProcessing,
  isSpeaking,
  voiceStage,
  voiceDetail,
  micLevel = 0,
  onCancel,
  onSend,
  onStopSpeaking,
}: Props) {
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const active = isRecording || isProcessing || isSpeaking;
  const state: OrbState = isSpeaking ? "speaking" : isProcessing ? "processing" : "listening";
  const theme = THEME[state];

  const overlayOpacity = useSharedValue(0);
  const orbScale = useSharedValue(0.85);
  const ringScale = useSharedValue(1);
  const spinDeg = useSharedValue(0);
  const controlsOpacity = useSharedValue(0);

  useEffect(() => {
    overlayOpacity.value = withTiming(active ? 1 : 0, { duration: 260, easing: Easing.out(Easing.quad) });
    orbScale.value = withTiming(active ? 1 : 0.85, {
      duration: 260,
      easing: Easing.out(Easing.back(1.3)),
    });
    controlsOpacity.value = withTiming(active ? 1 : 0, { duration: 260 });
  }, [active]);

  // ✅ Idle "breathing" pulse while listening/waiting — same sine-
  // wave feel as the web's idlePulse, implemented as a repeating
  // reanimated sequence instead of a requestAnimationFrame loop.
  useEffect(() => {
    if (isRecording) {
      // ✅ Driven by live micLevel via a separate effect below —
      // this branch just stops any idle-pulse loop from a prior
      // state so it doesn't fight with the real-time updates.
      cancelAnimation(ringScale);
    } else if (active) {
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 1300, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.0, { duration: 1300, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      );
    } else {
      cancelAnimation(ringScale);
      ringScale.value = withTiming(1, { duration: 200 });
    }
    return () => cancelAnimation(ringScale);
  }, [isRecording, active]);

  useEffect(() => {
    if (isProcessing) {
      spinDeg.value = withRepeat(withTiming(360, { duration: 1100, easing: Easing.linear }), -1, false);
    } else {
      cancelAnimation(spinDeg);
      spinDeg.value = 0;
    }
    return () => cancelAnimation(spinDeg);
  }, [isProcessing]);

  useEffect(() => {
    if (!isRecording) return;
    // ✅ Same scale formula as the web's ringScale = 1 + level * 0.35
    // — smoothed with a short timing tween per update (mic level
    // arrives every ~80ms from useAudioRecorderState's poll) rather
    // than snapping instantly, for a natural pulse instead of jitter.
    ringScale.value = withTiming(1 + micLevel * 0.45, { duration: 90, easing: Easing.out(Easing.quad) });
  }, [isRecording, micLevel]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));
  const orbWrapStyle = useAnimatedStyle(() => ({ transform: [{ scale: orbScale.value }] }));
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: ringScale.value }] }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spinDeg.value}deg` }] }));
  const controlsStyle = useAnimatedStyle(() => ({
    opacity: controlsOpacity.value,
    transform: [{ translateY: controlsOpacity.value === 0 ? 6 : 0 }],
  }));

  const statusText =
    state === "listening"
      ? t("voice_state_listening")
      : state === "processing"
      ? `${t(STAGE_KEY[voiceStage ?? ""] ?? "ai_stage_thinking")}${voiceDetail ? `: “${voiceDetail}”` : ""}`
      : t("voice_state_speaking");

  return (
    <Modal visible={active} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.overlay, overlayStyle]}>
        <BlurView intensity={20} tint="dark" style={StyleSheet.absoluteFill} />

        <Text style={[styles.statusText, { fontFamily: fontSemibold }]}>{statusText}</Text>

        <Animated.View style={[styles.orbWrap, orbWrapStyle]}>
          <Animated.View
            style={[
              styles.ring,
              ringStyle,
              { backgroundColor: theme.ring },
            ]}
          />
          <View
            style={[
              styles.glowCircle,
              { backgroundColor: theme.glow },
            ]}
          />
          <LinearGradient
            colors={[theme.from, theme.to]}
            style={styles.core}
          >
            {isProcessing && (
              <Animated.View style={[styles.spinnerRing, spinStyle]} />
            )}
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.controls, controlsStyle]}>
          {isRecording && (
            <>
              <GlassButton onPress={onCancel} danger>
                <Ionicons name="close" size={20} color="rgba(248,113,113,0.9)" />
              </GlassButton>
              <GlassButton onPress={onSend}>
                <Ionicons name="send" size={18} color="rgba(255,255,255,0.85)" />
              </GlassButton>
            </>
          )}

          {(isProcessing || isSpeaking) && (
            <GlassButton onPress={onStopSpeaking}>
              <Ionicons name="square" size={16} color="rgba(255,255,255,0.85)" />
            </GlassButton>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  statusText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 28,
  },
  orbWrap: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  glowCircle: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.6,
  },
  core: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  spinnerRing: {
    position: "absolute",
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2.5,
    borderColor: "transparent",
    borderTopColor: "rgba(255,255,255,0.85)",
    borderRightColor: "rgba(255,255,255,0.35)",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  glassButtonWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
  },
  glassButton: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
