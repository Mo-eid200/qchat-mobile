import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { BackHandler, Dimensions, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import type { ChatModel } from "../lib/api/models";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";
import type { EffortLevel } from "./EffortSelectSheet";

function groupModels(models: ChatModel[]): [string, ChatModel[]][] {
  const map = new Map<string, ChatModel[]>();
  for (const m of models) {
    if (!map.has(m.displayGroup)) map.set(m.displayGroup, []);
    map.get(m.displayGroup)!.push(m);
  }
  for (const list of map.values()) list.sort((a, b) => a.displayOrder - b.displayOrder);
  return Array.from(map.entries());
}

export default function ModelSelectSheet({
  visible,
  onClose,
  models,
  selectedId,
  onSelect,
  effort,
  onEffortPress,
}: {
  visible: boolean;
  onClose: () => void;
  models: ChatModel[];
  selectedId: string;
  onSelect: (id: string) => void;
  effort?: EffortLevel;
  onEffortPress?: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const fontBold = useAppFont("bold");

  // 🔧 "صفحة فرعية" بتنزلق من اليمين جوه نفس النافذة (زي Stack
  // Navigation) -- مش قائمة بتتمدد مكانها.
  const [showAll, setShowAll] = useState(false);
  const slide = useSharedValue(0);

  useEffect(() => {
    slide.value = withTiming(showAll ? 1 : 0, { duration: 280, easing: Easing.out(Easing.cubic) });
  }, [showAll]);

  // 🔧 زرار الرجوع الفعلي في أندرويد -- لو إحنا في "More Models"،
  // يرجّع للصفحة الرئيسية بدل ما يقفل النافذة كلها.
  useEffect(() => {
    if (!visible || !showAll) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setShowAll(false);
      return true;
    });
    return () => sub.remove();
  }, [visible, showAll]);

  const groups = useMemo(() => groupModels(models), [models]);
  const quickPicks = useMemo(() => groups.map(([, list]) => list[0]).filter(Boolean), [groups]);

  const mainPageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -slide.value * 400 }],
    opacity: 1 - slide.value,
  }));
  const allPageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - slide.value) * 400 }],
    opacity: slide.value,
  }));

  function renderModelRow(m: ChatModel, isLast: boolean) {
    const isSelected = m.id === selectedId;
    return (
      <Pressable
        key={m.id}
        onPress={() => onSelect(m.id)}
        style={[styles.row, !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.rowTitleLine}>
            <Text style={[styles.rowTitle, { fontFamily: fontSemibold, color: isSelected ? colors.accentBlue : colors.textPrimary }]}>
              {m.name}
            </Text>
            <View style={[styles.badge, { backgroundColor: `${colors.accentBlue}1F` }]}>
              <Text style={[styles.badgeText, { fontFamily: fontRegular, color: colors.accentBlue }]}>{m.generationLabel}</Text>
            </View>
          </View>
          {m.description ? (
            <Text style={[styles.rowSubtitle, { fontFamily: fontRegular, color: isSelected ? `${colors.accentBlue}CC` : colors.textMuted }]}>
              {m.description}
            </Text>
          ) : null}
        </View>
        {isSelected && <Feather name="check" size={18} color={colors.accentBlue} />}
      </Pressable>
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} bottomOffset={150}>
      <View style={styles.slideClip}>
        {/* 🔧 الصفحة الرئيسية */}
        <Animated.View style={[styles.page, mainPageStyle]} pointerEvents={showAll ? "none" : "auto"}>
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={12}>
              <Feather name="x" size={22} color={colors.textSecondary} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("model_select_title")}</Text>
            <View style={{ width: 22 }} />
          </View>

          <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
            {quickPicks.map((m, i) => renderModelRow(m, i === quickPicks.length - 1))}
          </View>

          {onEffortPress ? (
          <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onEffortPress}>
            <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
              <Feather name="clock" size={16} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.navLabel, { fontFamily: fontRegular, color: colors.textPrimary }]}>{t("model_effort_label")}</Text>
              <Text style={[styles.navValue, { fontFamily: fontRegular, color: colors.accentBlue }]}>
                {t(`model_effort_${effort ?? "medium"}` as any)}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
          ) : null}

          <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={() => setShowAll(true)}>
            <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
              <Feather name="more-horizontal" size={16} color={colors.textSecondary} />
            </View>
            <Text style={[styles.navLabel, { flex: 1, fontFamily: fontSemibold, color: colors.textPrimary }]}>
              {t("model_more_models")}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </Animated.View>

        {/* 🔧 صفحة "More Models" -- كل الموديلات مقسّمة لمجموعات */}
        <Animated.View style={[styles.page, styles.pageAbsolute, allPageStyle]} pointerEvents={showAll ? "auto" : "none"}>
          <View style={styles.header}>
            <Pressable onPress={() => setShowAll(false)} hitSlop={12}>
              <Feather name="chevron-left" size={24} color={colors.textSecondary} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("model_more_models")}</Text>
            <View style={{ width: 22 }} />
          </View>

          {/* 🔧 الصفحة دي absolute (عشان الحركة)، فسكرول النافذة
              الأساسية مش بيوصلها -- محتاجة سكرول خاص بيها هي بس. */}
          <ScrollView style={styles.subPageScroll} showsVerticalScrollIndicator={false}>
            {groups.map(([groupKey, groupModelsList]) => (
              <View key={groupKey}>
                <Text style={[styles.sectionLabel, { fontFamily: fontSemibold, color: colors.accentBlue }]}>{groupKey}</Text>
                <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
                  {groupModelsList.map((m, i) => renderModelRow(m, i === groupModelsList.length - 1))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </BottomSheet>
  );
}

const { height: SCREEN_H } = Dimensions.get("window");

const styles = StyleSheet.create({
  slideClip: { overflow: "hidden" },
  subPageScroll: { maxHeight: SCREEN_H * 0.65 },
  page: { width: "100%" },
  pageAbsolute: { position: "absolute", top: 0, left: 0, right: 0 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  title: { fontSize: 16 },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    paddingHorizontal: 18,
    marginBottom: 6,
  },
  group: {
    marginHorizontal: 14,
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  rowTitleLine: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  rowTitle: { fontSize: 15 },
  rowSubtitle: { fontSize: 13, marginTop: 2 },
  badge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: "700" },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 12,
  },
  navIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: { fontSize: 14 },
  navValue: { fontSize: 13, marginTop: 1 },
});
