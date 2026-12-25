import * as LocalAuthentication from "expo-local-authentication";
import { useEffect, useRef, useState } from "react";
import { AppState, Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./ui/AppText";
import { useColors } from "../constants/colors";
import { useSecurity } from "../context/SecurityContext";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";

const LOGO_SOURCE = require("../../assets/corelogo.png");

// 🔧 بيراقب حالة التطبيق (Foreground/Background) -- لحظة ما يرجع من
// الخلفية وقفل البصمة مفعّل، بيقفل الشاشة فورًا ويطلب المصادقة تاني
// قبل ما يوري أي محتوى -- نفس فكرة واتساب بالظبط.
export default function AppLockGate({ children }: { children: React.ReactNode }) {
  const { biometricLockEnabled, biometricAvailable } = useSecurity();
  const colors = useColors();
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");

  const [locked, setLocked] = useState(false);
  const appState = useRef(AppState.currentState);
  const shouldLock = biometricLockEnabled && biometricAvailable;

  async function attemptUnlock() {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: t("security_unlock_prompt"),
      disableDeviceFallback: false,
    });
    if (result.success) setLocked(false);
  }

  useEffect(() => {
    if (shouldLock) {
      setLocked(true);
      attemptUnlock();
    } else {
      setLocked(false);
    }
  }, [shouldLock]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      const cameBackFromBackground =
        appState.current.match(/inactive|background/) && nextState === "active";

      if (cameBackFromBackground && shouldLock) {
        setLocked(true);
        attemptUnlock();
      }
      appState.current = nextState;
    });
    return () => sub.remove();
  }, [shouldLock]);

  return (
    <>
      {children}
      {locked && (
        <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: colors.bg }]}>
          <Image source={LOGO_SOURCE} style={styles.logo} resizeMode="contain" />
          <Text style={[styles.title, { fontFamily: fontSemibold, color: colors.textPrimary }]}>
            {t("security_locked_title")}
          </Text>
          <TouchableOpacity onPress={attemptUnlock} style={[styles.unlockBtn, { backgroundColor: colors.accentBlue }]}>
            <Text style={[styles.unlockText, { fontFamily: fontSemibold }]}>{t("security_unlock_button")}</Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  logo: { width: 64, height: 64, marginBottom: 8 },
  title: { fontSize: 16 },
  unlockBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999 },
  unlockText: { color: "#fff", fontSize: 14 },
});
