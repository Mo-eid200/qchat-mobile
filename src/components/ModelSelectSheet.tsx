import { Feather, Ink } from "@/components/ink";
import { INK_ACCENT } from "@/components/ink/ink-draw";
import { useEffect, useMemo, useState } from "react";
import { BackHandler, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "./ui/AppText";
import Svg, { Path } from "react-native-svg";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import type { ChatModel } from "../lib/api/models";
import { byLevel, levelCopy, levelOf, quickModels, type Level } from "../lib/modelLevels";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";
import type { EffortLevel } from "./EffortSelectSheet";

const SYMBOL = { 1: "bolt", 2: "scale", 3: "brain", 4: "crown" } as const;
const BOTTOM = 150;              // the sheet stands on the message bar
const groupOf = (m: ChatModel) => m.displayGroup;

// four strokes of our pen, each a little taller: the written ones are the model's level
const STROKES = [
  "M2 15C2.35 13.5 1.7 11.9 2.25 10.4", "M7.6 15.2C7.95 12.7 7.3 10.1 7.85 7.6",
  "M13.2 14.9C13.55 11.5 12.9 8 13.45 4.6", "M18.8 15.1C19.15 10.5 18.5 6 19.05 1.4",
];
function LevelMark({ level, faint }: { level: Level; faint: string }) {
  return (
    <Svg width={24} height={18} viewBox="0 0 21 17">
      {STROKES.map((d, i) => (
        <Path key={d} d={d} fill="none" strokeLinecap="round" stroke={i < level ? INK_ACCENT : faint}
          strokeWidth={i < level ? 2.6 : 1.6} opacity={i < level ? 1 : 0.25} />
      ))}
    </Svg>
  );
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
  const { t, language } = useTranslation();
  const copy = levelCopy(language);
  const rtl = language === "ar";
  const across = rtl ? ({ flexDirection: "row-reverse" } as const) : null;
  const align = { textAlign: rtl ? ("right" as const) : ("left" as const) };
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const fontBold = useAppFont("bold");

  // 🔧 "صفحة فرعية" بتنزلق من اليمين جوه نفس النافذة (زي Stack
  // Navigation) -- مش قائمة بتتمدد مكانها.
  const [showAll, setShowAll] = useState(false);
  // the full list needs more room than the short one, on any phone or tablet
  const { height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listHeight = Math.max(260, Math.min(screenH * 0.68, screenH - BOTTOM - insets.top - insets.bottom - 70));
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

  const levels = useMemo(() => byLevel(models, groupOf), [models]);
  const quickPicks = useMemo(() => quickModels(models, selectedId, groupOf), [models, selectedId]);

  const mainPageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -slide.value * 400 }],
    opacity: 1 - slide.value,
  }));
  const allPageStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (1 - slide.value) * 400 }],
    opacity: slide.value,
  }));

  // it opens on the short list every time
  useEffect(() => {
    if (!visible) setShowAll(false);
  }, [visible]);

  function renderModelRow(m: ChatModel, isLast: boolean, short: boolean) {
    const isSelected = m.id === selectedId;
    const level = levelOf(m.id, m.displayGroup);
    return (
      <Pressable
        key={m.id}
        onPress={() => onSelect(m.id)}
        accessibilityRole="radio"
        accessibilityState={{ checked: isSelected }}
        accessibilityLabel={`${m.name}, ${copy.level(level)}. ${copy.model(m.id, m.description)}`}
        style={[
          styles.row, across,
          isSelected && { backgroundColor: `${INK_ACCENT}1F` },
          !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        ]}
      >
        {short ? <Ink name={SYMBOL[level]} size={24} color={colors.textPrimary} /> : null}
        <View style={styles.rowText}>
          <View style={[styles.rowTitleLine, across]}>
            <Text style={[styles.rowTitle, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{m.name}</Text>
            {/* the version, as set in the catalog */}
            <Text style={[styles.version, { fontFamily: fontRegular, color: colors.textMuted }]}>{m.generationLabel}</Text>
          </View>
          <Text style={[styles.rowSubtitle, align, { fontFamily: fontRegular, color: colors.textMuted }]}>
            {copy.model(m.id, m.description)}
          </Text>
        </View>
        {short ? (
          <View style={styles.level}>
            <LevelMark level={level} faint={colors.textPrimary} />
            <Text style={[styles.levelText, { fontFamily: fontRegular, color: colors.textSecondary }]}>{copy.level(level)}</Text>
          </View>
        ) : null}
        <View style={styles.tick}>{isSelected ? <Feather name="check" size={18} color={colors.textPrimary} /> : null}</View>
      </Pressable>
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} bottomOffset={BOTTOM}>
      <View style={[styles.slideClip, showAll && { height: listHeight }]}>
        {/* 🔧 الصفحة الرئيسية */}
        <Animated.View style={[styles.page, mainPageStyle]} pointerEvents={showAll ? "none" : "auto"}>
          <View style={[styles.header, across]}>
            <Pressable onPress={onClose} hitSlop={12}>
              <Feather name="x" size={22} color={colors.textSecondary} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{copy.choose}</Text>
            <View style={{ width: 22 }} />
          </View>

          <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
            {quickPicks.map((m, i) => renderModelRow(m, i === quickPicks.length - 1, true))}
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

          <Pressable style={[styles.navRow, across, { backgroundColor: colors.surfaceFloating }]} onPress={() => setShowAll(true)}>
            <Text style={[styles.navLabel, align, { flex: 1, fontFamily: fontSemibold, color: colors.textPrimary }]}>{copy.all}</Text>
            <Feather name={rtl ? "chevron-left" : "chevron-right"} size={18} color={colors.textMuted} />
          </Pressable>
        </Animated.View>

        {/* 🔧 صفحة "More Models" -- كل الموديلات مقسّمة لمجموعات */}
        <Animated.View style={[styles.page, styles.pageAbsolute, allPageStyle]} pointerEvents={showAll ? "auto" : "none"}>
          <View style={[styles.header, across]}>
            <Pressable onPress={() => setShowAll(false)} hitSlop={12}>
              <Feather name="chevron-left" size={24} color={colors.textSecondary} />
            </Pressable>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{copy.all}</Text>
            <View style={{ width: 22 }} />
          </View>

          {/* 🔧 الصفحة دي absolute (عشان الحركة)، فسكرول النافذة
              الأساسية مش بيوصلها -- محتاجة سكرول خاص بيها هي بس. */}
          <ScrollView style={styles.subPageScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            {levels.map(({ level, models: list }) => (
              <View key={level}>
                <View style={[styles.sectionHead, across]}>
                  <LevelMark level={level} faint={colors.textPrimary} />
                  <Text style={[styles.sectionTitle, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{copy.level(level)}</Text>
                  <Text style={[styles.sectionNote, { fontFamily: fontRegular, color: colors.textMuted, textAlign: rtl ? "left" : "right" }]}>
                    {copy.note(level)}
                  </Text>
                </View>
                <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
                  {list.map((m, i) => renderModelRow(m, i === list.length - 1, false))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  slideClip: { overflow: "hidden" },
  subPageScroll: { flex: 1 },
  page: { width: "100%" },
  pageAbsolute: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  title: { fontSize: 16 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 20, marginBottom: 8 },
  sectionTitle: { fontSize: 15 },
  sectionNote: { flex: 1, fontSize: 12.5 },
  group: {
    marginHorizontal: 14,
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 13, paddingVertical: 13, paddingHorizontal: 16 },
  rowText: { flex: 1, minWidth: 0 },
  rowTitleLine: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 8 },
  rowTitle: { fontSize: 15 },
  version: { fontSize: 12 },
  rowSubtitle: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  level: { width: 76, alignItems: "center", gap: 3 },
  levelText: { fontSize: 11.5, textAlign: "center" },
  tick: { width: 18, alignItems: "center" },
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
