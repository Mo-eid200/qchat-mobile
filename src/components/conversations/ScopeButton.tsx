import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useColors } from "../../constants/colors";

export type ScopeTone = "chat" | "project" | "agent" | "members";

// 🔧 بقت hook -- عشان تقدر تقرا اللون المختار فعليًا من AccentContext
// (عن طريق useColors)، مش لون أزرق ثابت. accentBlue هنا بترجع لون
// التمييز المختار من المستخدم، accentRed لـ Workspace ثابت، accentViolet
// لـ Agents ثابت (سياق تالت مستقل مش قابل للتخصيص).
export function useScopeAccentColor(environment: "personal" | "workspace", tone: ScopeTone): string {
  const colors = useColors();
  if (tone === "agent") return colors.accentViolet;
  return environment === "workspace" ? colors.accentRed : colors.accentBlue;
}

export default function ScopeButton({
  icon,
  title,
  subtitle,
  active,
  tone,
  environment,
  onPress,
  trailing,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  active: boolean;
  tone: ScopeTone;
  environment: "personal" | "workspace";
  onPress?: () => void;
  trailing?: React.ReactNode;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const colors = useColors();
  const accent = useScopeAccentColor(environment, tone);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.wrap,
        active
          ? { backgroundColor: `${accent}18`, borderColor: `${accent}33` }
          : { backgroundColor: `${colors.textPrimary}08`, borderColor: colors.border },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${accent}22` }]}>
        {icon}
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={[styles.title, { fontFamily: fontSemibold, color: active ? accent : colors.textSecondary }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(10),
    height: moderateScale(40),
    borderRadius: moderateScale(10),
    paddingHorizontal: moderateScale(10),
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: {
    width: moderateScale(26),
    height: moderateScale(26),
    borderRadius: moderateScale(7),
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: moderateScale(13) },
  subtitle: { fontSize: moderateScale(11), marginTop: 1 },
});
