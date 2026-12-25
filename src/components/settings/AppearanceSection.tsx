import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { ACCENT_PRESETS, useAccent, type AccentKey } from "../../context/AccentContext";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import SettingsSection from "./SectionLabel";
import { SettingsNavRow } from "./SettingsRow";

type ModeDef = {
  key: "system" | "light" | "dark";
  labelKey: "appearance_system" | "appearance_light" | "appearance_dark";
  icon: keyof typeof Feather.glyphMap;
};

const MODES: ModeDef[] = [
  { key: "system", labelKey: "appearance_system", icon: "smartphone" },
  { key: "light", labelKey: "appearance_light", icon: "sun" },
  { key: "dark", labelKey: "appearance_dark", icon: "moon" },
];

const ACCENT_KEYS = Object.keys(ACCENT_PRESETS) as AccentKey[];

function AccentSwatch({
  color,
  isSelected,
  onPress,
}: {
  color: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(isSelected ? 1 : 0.86);

  React.useEffect(() => {
    scale.value = withSpring(isSelected ? 1 : 0.86, { damping: 14, stiffness: 260 });
  }, [isSelected]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable onPress={onPress} hitSlop={6} style={styles.swatchTouch}>
      <Animated.View style={[styles.swatchRing, isSelected && { borderColor: color }, animStyle]}>
        <View style={[styles.swatchDot, { backgroundColor: color }]}>
          {isSelected && <Feather name="check" size={moderateScale(12)} color="#fff" />}
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function AppearanceSection({
  mode,
  onChangeMode,
  languageLabel,
  onPressLanguage,
}: {
  mode: "system" | "light" | "dark";
  onChangeMode: (m: "system" | "light" | "dark") => void;
  languageLabel: string;
  onPressLanguage?: () => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const { accentKey, setAccentKey } = useAccent();

  return (
    <SettingsSection title={t("appearance_title")}>
      <View style={[styles.segmentWrap, { borderBottomColor: colors.border }]}>
        {MODES.map((m) => {
          const active = mode === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => onChangeMode(m.key)}
              style={[styles.segment, active && { backgroundColor: `${colors.accentBlue}18` }]}
            >
              <Feather
                name={m.icon}
                size={moderateScale(15)}
                color={active ? colors.accentBlue : colors.textSecondary}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  { fontFamily: fontSemibold, color: active ? colors.accentBlue : colors.textSecondary },
                ]}
              >
                {t(m.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.accentBlock, { borderBottomColor: colors.border }]}>
        <View style={styles.accentHeader}>
          <Text style={[styles.accentLabel, { fontFamily: fontRegular, color: colors.textMuted }]}>
            {t("appearance_accent")}
          </Text>
          <Text style={[styles.accentValue, { fontFamily: fontSemibold, color: ACCENT_PRESETS[accentKey] }]}>
            {t(`accent_${accentKey}` as const)}
          </Text>
        </View>

        <View style={styles.swatchRow}>
          {ACCENT_KEYS.map((key) => (
            <AccentSwatch
              key={key}
              color={ACCENT_PRESETS[key]}
              isSelected={accentKey === key}
              onPress={() => setAccentKey(key)}
            />
          ))}
        </View>
      </View>

      <SettingsNavRow icon="globe" label={t("appearance_language")} value={languageLabel} onPress={onPressLanguage} withDivider={false} />
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  segmentWrap: {
    flexDirection: "row",
    padding: moderateScale(4),
    gap: moderateScale(4),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: moderateScale(10),
    borderRadius: moderateScale(10),
    gap: moderateScale(4),
  },
  segmentLabel: { fontSize: moderateScale(11.5) },
  accentBlock: {
    paddingHorizontal: moderateScale(14),
    paddingTop: moderateScale(12),
    paddingBottom: moderateScale(14),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  accentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: moderateScale(10),
  },
  accentLabel: { fontSize: moderateScale(12.5) },
  accentValue: { fontSize: moderateScale(12.5) },
  swatchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  swatchTouch: {
    padding: moderateScale(2),
  },
  swatchRing: {
    width: moderateScale(30),
    height: moderateScale(30),
    borderRadius: moderateScale(15),
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchDot: {
    width: moderateScale(24),
    height: moderateScale(24),
    borderRadius: moderateScale(12),
    alignItems: "center",
    justifyContent: "center",
  },
});
