import { useTheme } from "../context/ThemeContext";
import { Feather, MaterialCommunityIcons } from "@/components/ink";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { moderateScale } from "react-native-size-matters";
import { Text } from "./ui/AppText";
import { GoldQLogo } from "./GoldQLogo";
import { useColors } from "../constants/colors";
import { useSecurity, type UnlockKind } from "../context/SecurityContext";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";

// =====================================================================
// The app lock (like WhatsApp's): with it on, the app opens only after the
// fingerprint, the face or the phone's screen lock. It asks when the app
// starts and when it comes back after the chosen time away. While the app is
// in the background its content is covered, so the phone's recent-apps view
// never shows a conversation.
// =====================================================================

/** A trip to the camera, a file or a share sheet this short never locks. */
const QUICK_TRIP_MS = 3000;

function UnlockIcon({ kind, color }: { kind: UnlockKind; color: string }) {
  const size = moderateScale(22);
  if (kind === "face") return <MaterialCommunityIcons name="face-recognition" size={size} color={color} />;
  if (kind === "fingerprint") return <MaterialCommunityIcons name="fingerprint" size={size} color={color} />;
  if (kind === "iris") return <MaterialCommunityIcons name="eye-outline" size={size} color={color} />;
  return <Feather name="lock" size={size} color={color} />;
}

export default function AppLockGate({ children }: { children: React.ReactNode }) {
  const { ready, biometricLockEnabled, biometricAvailable, unlockKind, lockAfterMs, authenticating, authenticate } = useSecurity();
  const colors = useColors();
  const { scheme } = useTheme();
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");

  const shouldLock = biometricLockEnabled && biometricAvailable;
  const [locked, setLocked] = useState(false);
  const [covered, setCovered] = useState(false);
  const [failed, setFailed] = useState(false);
  const leftAt = useRef<number | null>(null);
  const startedLocked = useRef(false);

  const attemptUnlock = useCallback(async () => {
    setFailed(false);
    const ok = await authenticate(t("security_unlock_prompt"));
    if (ok) {
      setLocked(false);
      setCovered(false);
    } else setFailed(true);
  }, [authenticate, t]);

  // opening the app: locked from the first frame
  useEffect(() => {
    if (!ready || startedLocked.current) return;
    startedLocked.current = true;
    if (shouldLock) {
      setLocked(true);
      attemptUnlock();
    }
  }, [ready, shouldLock, attemptUnlock]);

  // turned off in settings: open at once
  useEffect(() => {
    if (ready && !shouldLock) {
      setLocked(false);
      setCovered(false);
    }
  }, [ready, shouldLock]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (!shouldLock || authenticating.current) return;
      if (next === "background" || next === "inactive") {
        if (leftAt.current === null) leftAt.current = Date.now();
        setCovered(true);
        return;
      }
      if (next === "active") {
        const away = leftAt.current === null ? 0 : Date.now() - leftAt.current;
        leftAt.current = null;
        if (locked) return;
        if (away > Math.max(QUICK_TRIP_MS, lockAfterMs)) {
          setLocked(true);
          attemptUnlock();
        } else setCovered(false);
      }
    });
    return () => sub.remove();
  }, [shouldLock, lockAfterMs, locked, attemptUnlock, authenticating]);

  const blocking = locked;
  const methodLabel =
    unlockKind === "face" ? t("security_unlock_face")
    : unlockKind === "fingerprint" ? t("security_unlock_fingerprint")
    : t("security_unlock_passcode");

  return (
    <>
      {children}
      {(blocking || covered) && (
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(220)}
          style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: colors.bg }]}
          accessibilityViewIsModal
        >
          <LinearGradient
            colors={["rgba(245,197,66,0.10)", "rgba(245,197,66,0)"]}
            style={styles.glow}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            pointerEvents="none"
          />
          <GoldQLogo size={moderateScale(30)} chatColor={colors.textPrimary} onLight={scheme === "light"} />
          {locked && (
            <>
              <View style={[styles.lockBadge, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
                <Feather name="lock" size={moderateScale(14)} color={colors.accentGold} />
                <Text style={[styles.badgeText, { fontFamily: fontRegular, color: colors.textSecondary }]}>{t("security_locked_title")}</Text>
              </View>
              <Pressable
                onPress={attemptUnlock}
                style={({ pressed }) => [styles.unlockBtn, { backgroundColor: colors.textPrimary, opacity: pressed ? 0.85 : 1 }]}
                accessibilityRole="button"
                accessibilityLabel={methodLabel}
              >
                <UnlockIcon kind={unlockKind} color={colors.bg} />
                <Text style={[styles.unlockText, { fontFamily: fontSemibold, color: colors.bg }]}>{methodLabel}</Text>
              </Pressable>
              {failed && (
                <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("security_unlock_retry")}</Text>
              )}
            </>
          )}
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { zIndex: 999, elevation: 999, alignItems: "center", justifyContent: "center", gap: moderateScale(22), paddingHorizontal: 32 },
  glow: { position: "absolute", top: 0, left: 0, right: 0, height: "55%" },
  lockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeText: { fontSize: moderateScale(12.5) },
  unlockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: moderateScale(26),
    height: moderateScale(50),
    borderRadius: 999,
    marginTop: moderateScale(6),
  },
  unlockText: { fontSize: moderateScale(15) },
  hint: { fontSize: moderateScale(12.5), textAlign: "center" },
});
