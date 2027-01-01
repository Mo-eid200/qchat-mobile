import { View, Text } from "@/components/ui/Dir";
import React from "react";
import { StyleSheet } from "react-native";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useAppFont } from "../../lib/useAppFont";

export default function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const fontSemibold = useAppFont("semibold");
  const colors = useColors();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { fontFamily: fontSemibold, color: colors.textMuted }]}>{title}</Text>
      <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: moderateScale(18) },
  title: {
    fontSize: moderateScale(11),
    letterSpacing: 0.6,
    textTransform: "uppercase",
    paddingHorizontal: moderateScale(6),
    marginBottom: moderateScale(6),
  },
  group: {
    borderRadius: moderateScale(14),
    overflow: "hidden",
  },
});
