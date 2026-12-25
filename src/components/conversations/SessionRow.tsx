import { Feather } from "@expo/vector-icons";
import React, { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useColors } from "../../constants/colors";
import type { SessionItem } from "../../types/sidebar";
import type { Anchor } from "../PopoverMenu";

export default function SessionRow({
  session,
  active,
  accentColor,
  onPress,
  onLongPress,
}: {
  session: SessionItem;
  active: boolean;
  accentColor: string;
  onPress: () => void;
  // 🔧 بترجع مكان الصف نفسه (Anchor) عشان القائمة المنبثقة تظهر
  // بالظبط جمبه، بغض النظر عن مكانه في القائمة (شات عادي أو جوه مشروع).
  onLongPress?: (anchor: Anchor) => void;
}) {
  const fontRegular = useAppFont("regular");
  const colors = useColors();
  const rowRef = useRef<View>(null);

  function handleLongPress() {
    rowRef.current?.measureInWindow((x, y, width, height) => {
      onLongPress?.({ x, y, width, height });
    });
  }

  return (
    <Pressable
      ref={rowRef}
      onPress={onPress}
      onLongPress={onLongPress ? handleLongPress : undefined}
      delayLongPress={280}
      style={[styles.row, active && { backgroundColor: `${accentColor}14` }]}
    >
      {session.unread && <View style={[styles.unreadDot, { backgroundColor: accentColor }]} />}

      <Text
        style={[styles.title, { fontFamily: fontRegular, color: active ? colors.textPrimary : colors.textSecondary }]}
        numberOfLines={1}
      >
        {session.title || "Untitled"}
      </Text>

      {session.pinned && <Feather name="bookmark" size={moderateScale(12)} color={colors.textMuted} />}
      {session.starred && <Feather name="star" size={moderateScale(12)} color={colors.accentGold} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(6),
    height: moderateScale(34),
    borderRadius: moderateScale(8),
    paddingHorizontal: moderateScale(8),
  },
  unreadDot: {
    width: moderateScale(5),
    height: moderateScale(5),
    borderRadius: moderateScale(2.5),
  },
  title: { flex: 1, fontSize: moderateScale(12.5) },
});
