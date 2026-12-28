import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { LOCK_AFTER_CHOICES, useSecurity, type LockAfter } from "../../context/SecurityContext";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { select } from "../../lib/haptics";
import SettingsSection from "./SectionLabel";
import { SettingsToggleRow } from "./SettingsRow";

// App lock: on/off (asks for the fingerprint, face or screen lock first) and
// how long the app may stay in the background before it asks again.
export default function SecuritySection() {
  const { t } = useTranslation();
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const { biometricLockEnabled, setBiometricLockEnabled, biometricAvailable, unlockKind, lockAfterMs, setLockAfterMs } = useSecurity();
  const [note, setNote] = useState<string | null>(null);

  const label =
    unlockKind === "face" ? t("security_lock_face")
    : unlockKind === "fingerprint" ? t("security_lock_fingerprint")
    : t("security_biometric_lock");

  async function toggle(v: boolean) {
    setNote(null);
    if (v && !biometricAvailable) return setNote(t("security_biometric_unavailable"));
    const ok = await setBiometricLockEnabled(v, v ? t("security_confirm_on") : t("security_confirm_off"));
    if (!ok) setNote(t("security_not_changed"));
  }

  const afterLabel = (ms: LockAfter) =>
    ms === 0 ? t("security_after_now") : ms === 60_000 ? t("security_after_1m") : t("security_after_15m");

  return (
    <SettingsSection title={t("security_title")}>
      <SettingsToggleRow icon="lock" label={label} value={biometricLockEnabled} onChange={toggle} withDivider={biometricLockEnabled} />

      {biometricLockEnabled && (
        <View style={styles.afterWrap}>
          <Text style={[styles.afterTitle, { fontFamily: fontRegular, color: colors.textSecondary }]}>{t("security_after_title")}</Text>
          <View style={styles.chips}>
            {LOCK_AFTER_CHOICES.map((ms) => {
              const on = ms === lockAfterMs;
              return (
                <Pressable
                  key={ms}
                  onPress={() => {
                    select();
                    setLockAfterMs(ms);
                  }}
                  style={[
                    styles.chip,
                    { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: on ? colors.surfaceFloating : "transparent" },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.chipText, { fontFamily: on ? fontSemibold : fontRegular, color: on ? colors.textPrimary : colors.textSecondary }]}>
                    {afterLabel(ms)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textDisabled }]}>
        {note ?? (biometricAvailable ? t("security_lock_hint") : t("security_biometric_unavailable"))}
      </Text>
    </SettingsSection>
  );
}

const styles = {
  afterWrap: { paddingHorizontal: moderateScale(14), paddingTop: moderateScale(10), gap: moderateScale(8) },
  afterTitle: { fontSize: moderateScale(12.5) },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: moderateScale(8) },
  chip: { paddingHorizontal: moderateScale(12), paddingVertical: moderateScale(6), borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: moderateScale(12.5) },
  hint: {
    fontSize: moderateScale(11.5),
    lineHeight: moderateScale(16),
    paddingHorizontal: moderateScale(14),
    paddingTop: moderateScale(8),
    paddingBottom: moderateScale(10),
  },
} as const;
