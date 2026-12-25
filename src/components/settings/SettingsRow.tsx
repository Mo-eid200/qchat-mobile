import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useAppFont } from "../../lib/useAppFont";

type BaseProps = {
  icon: keyof typeof Feather.glyphMap;
  iconColor?: string;
  label: string;
  withDivider?: boolean;
  destructive?: boolean;
};

export function SettingsNavRow({
  icon,
  iconColor,
  label,
  value,
  onPress,
  withDivider,
  destructive,
}: BaseProps & { value?: string; onPress?: () => void }) {
  const fontRegular = useAppFont("regular");
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, withDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
      android_ripple={{ color: `${colors.textPrimary}0F` }}
    >
      <Feather name={icon} size={16} color={destructive ? colors.destructive : iconColor ?? colors.textSecondary} />
      <Text
        style={[
          styles.label,
          { fontFamily: fontRegular, color: destructive ? colors.destructive : colors.textPrimary },
        ]}
      >
        {label}
      </Text>
      {value ? <Text style={[styles.value, { fontFamily: fontRegular, color: colors.textMuted }]}>{value}</Text> : null}
      {onPress && !destructive ? (
        <Feather name="chevron-right" size={16} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

export function SettingsToggleRow({
  icon,
  iconColor,
  label,
  value,
  onChange,
  withDivider,
}: BaseProps & { value: boolean; onChange: (v: boolean) => void }) {
  const fontRegular = useAppFont("regular");
  const colors = useColors();
  return (
    <View style={[styles.row, withDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
      <Feather name={icon} size={16} color={iconColor ?? colors.textSecondary} />
      <Text style={[styles.label, { fontFamily: fontRegular, color: colors.textPrimary }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "#3a3a3d", true: colors.accentBlue }}
        thumbColor={colors.textPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(12),
    paddingVertical: moderateScale(12),
    paddingHorizontal: moderateScale(14),
  },
  label: { flex: 1, fontSize: moderateScale(13.5) },
  value: { fontSize: moderateScale(12.5) },
});
