import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";

export type MemoryEntry = { id: string; text: string; createdAt: string };

const MOCK_MEMORIES: MemoryEntry[] = [
  { id: "m1", text: "بيشتغل على OpenQCore ومقره ألبانيا", createdAt: "قبل يومين" },
  { id: "m2", text: "بيفضّل الردود المختصرة والمباشرة", createdAt: "من أسبوع" },
  { id: "m3", text: "بيستخدم React Native + Expo للتطبيق", createdAt: "من أسبوعين" },
];

export default function MemoryManagerSheet({
  visible,
  onClose,
  memoryEnabled,
  onToggleMemoryEnabled,
}: {
  visible: boolean;
  onClose: () => void;
  memoryEnabled: boolean;
  onToggleMemoryEnabled: (v: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const [memories, setMemories] = useState<MemoryEntry[]>(MOCK_MEMORIES);

  const opacity = useSharedValue(0);
  const translateX = useSharedValue(40);

  React.useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.ease) });
      translateX.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
    } else {
      opacity.value = 0;
      translateX.value = 40;
    }
  }, [visible]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  function deleteOne(id: string) {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  }

  function clearAll() {
    setMemories([]);
  }

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.wrap, { paddingTop: insets.top, backgroundColor: colors.bg }, style]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.backBtn}>
            <Feather name="chevron-left" size={22} color={colors.textSecondary} />
          </Pressable>
          <Text style={[styles.headerTitle, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("memory_header_title")}</Text>
          <View style={{ width: 30 }} />
        </View>

        <View style={[styles.masterToggle, { backgroundColor: colors.surfaceFloating }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.masterLabel, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("memory_reference_label")}</Text>
            <Text style={[styles.masterHint, { fontFamily: fontRegular, color: colors.textMuted }]}>
              {t("memory_reference_hint")}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {!memoryEnabled ? (
            <Text style={[styles.disabledHint, { fontFamily: fontRegular, color: colors.textMuted }]}>
              {t("memory_disabled_hint")}
            </Text>
          ) : null}

          {memories.length === 0 ? (
            <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>{t("memory_empty")}</Text>
          ) : (
            memories.map((m) => (
              <View key={m.id} style={[styles.memoryRow, { backgroundColor: colors.surfaceFloating }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.memoryText, { fontFamily: fontRegular, color: colors.textPrimary }]}>{m.text}</Text>
                  <Text style={[styles.memoryDate, { fontFamily: fontRegular, color: colors.textMuted }]}>{m.createdAt}</Text>
                </View>
                <Pressable onPress={() => deleteOne(m.id)} hitSlop={8}>
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                </Pressable>
              </View>
            ))
          )}

          {memories.length > 0 && (
            <Pressable onPress={clearAll} style={styles.clearAllBtn}>
              <Text style={[styles.clearAllText, { fontFamily: fontBold, color: colors.destructive }]}>{t("memory_clear_all")}</Text>
            </Pressable>
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(12),
    paddingBottom: verticalScale(10),
  },
  backBtn: { width: 30, height: 30, alignItems: "flex-start", justifyContent: "center" },
  headerTitle: { fontSize: moderateScale(16) },
  masterToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(10),
    borderRadius: moderateScale(14),
    padding: moderateScale(14),
    marginHorizontal: moderateScale(14),
    marginBottom: moderateScale(14),
  },
  masterLabel: { fontSize: moderateScale(13.5) },
  masterHint: { fontSize: moderateScale(11.5), marginTop: 3, lineHeight: moderateScale(16) },
  list: { paddingHorizontal: moderateScale(14), paddingBottom: verticalScale(30) },
  disabledHint: {
    fontSize: moderateScale(11.5),
    marginBottom: moderateScale(10),
    lineHeight: moderateScale(16),
  },
  empty: { fontSize: moderateScale(12.5), paddingVertical: moderateScale(20), textAlign: "center" },
  memoryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: moderateScale(10),
    borderRadius: moderateScale(12),
    padding: moderateScale(12),
    marginBottom: moderateScale(8),
  },
  memoryText: { fontSize: moderateScale(12.5), lineHeight: moderateScale(18) },
  memoryDate: { fontSize: moderateScale(10.5), marginTop: 4 },
  clearAllBtn: { alignItems: "center", paddingVertical: moderateScale(14) },
  clearAllText: { fontSize: moderateScale(13) },
});
