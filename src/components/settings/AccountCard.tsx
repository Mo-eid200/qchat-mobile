import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { RADIUS_FULL } from "../../constants/sizes";
import { useAppFont } from "../../lib/useAppFont";

export default function AccountCard({
  name,
  email,
  onPress,
}: {
  name: string;
  email: string;
  onPress?: () => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const colors = useColors();
  const initial = (name?.trim()?.[0] || email?.trim()?.[0] || "U").toUpperCase();

  return (
    <Pressable style={[styles.wrap, { backgroundColor: colors.surfaceFloating }]} onPress={onPress}>
      <View style={[styles.avatar, { backgroundColor: `${colors.accentBlue}22` }]}>
        <Text style={[styles.avatarText, { color: colors.accentBlue }]}>{initial}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { fontFamily: fontSemibold, color: colors.textPrimary }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.email, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={1}>
          {email}
        </Text>
      </View>
      <Feather name="chevron-right" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(12),
    borderRadius: moderateScale(16),
    padding: moderateScale(14),
    marginBottom: moderateScale(18),
  },
  avatar: {
    width: moderateScale(44),
    height: moderateScale(44),
    borderRadius: RADIUS_FULL,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: moderateScale(17), fontWeight: "700" },
  name: { fontSize: moderateScale(14.5) },
  email: { fontSize: moderateScale(12), marginTop: 1 },
});
