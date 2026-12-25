import React from "react";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import SettingsSection from "./SectionLabel";
import { SettingsToggleRow } from "./SettingsRow";

export default function SecuritySection({
  biometricEnabled,
  onToggleBiometric,
  biometricAvailable,
}: {
  biometricEnabled: boolean;
  onToggleBiometric: (v: boolean) => void;
  biometricAvailable: boolean;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontRegular = useAppFont("regular");

  return (
    <SettingsSection title={t("security_title")}>
      <SettingsToggleRow
        icon="lock"
        label={t("security_biometric_lock")}
        value={biometricEnabled}
        onChange={onToggleBiometric}
        withDivider={false}
      />
      {/* 🔧 لو الجهاز مفيهوش بصمة/وجه متسجّلة أصلاً، بنوضح السبب بدل
          ما المفتاح يفضل مش شغال من غير تفسير. */}
      {!biometricAvailable && (
        <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textDisabled }]}>
          {t("security_biometric_unavailable")}
        </Text>
      )}
    </SettingsSection>
  );
}

const styles = {
  hint: {
    fontSize: moderateScale(11.5),
    paddingHorizontal: moderateScale(14),
    paddingTop: moderateScale(2),
    paddingBottom: moderateScale(10),
  },
} as const;
