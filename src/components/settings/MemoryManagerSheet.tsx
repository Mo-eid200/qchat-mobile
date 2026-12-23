import { Feather } from "@expo/vector-icons";
import { exitFade, glide, stagger } from "../../lib/motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useMemo } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import {
  forgetAllMemory,
  forgetMemory,
  getMemory,
  getMemorySummary,
  rebuildMemorySummary,
  type MemoryItem,
} from "../../lib/api/settings";

export const MEMORY_KEY = (ws: string | null) => ["me-memory", ws ?? "personal"] as const;
const SUMMARY_KEY = ["me-memory-summary"] as const;

function when(iso?: string | null, lang = "en") {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * What Quark remembers, from /api/v1/me/memory (the same list as the
 * website): the summary of who you are, each saved memory with its date,
 * forget one, forget all, and the switch that turns memory on or off.
 */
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
  const fontSemibold = useAppFont("semibold");
  const { t, language } = useTranslation();
  const colors = useColors();
  const qc = useQueryClient();
  const { activeWorkspace } = useWorkspace();
  const ws = activeWorkspace?.id ?? null;

  const memory = useQuery({ queryKey: MEMORY_KEY(ws), queryFn: () => getMemory(ws), enabled: visible });
  const summary = useQuery({ queryKey: SUMMARY_KEY, queryFn: getMemorySummary, enabled: visible && !ws });

  const items: MemoryItem[] = useMemo(() => {
    const g = memory.data?.groups;
    if (!g) return [];
    return [...g.about, ...g.people, ...g.dates, ...g.plans, ...g.notes, ...g.moments];
  }, [memory.data]);

  const forgetOne = useMutation({
    mutationFn: (id: string) => forgetMemory(id, ws),
    onMutate: async (id) => {
      // gone at once; restored if the server says no
      await qc.cancelQueries({ queryKey: MEMORY_KEY(ws) });
      const before = qc.getQueryData(MEMORY_KEY(ws));
      qc.setQueryData(MEMORY_KEY(ws), (old: any) =>
        old
          ? {
              ...old,
              groups: Object.fromEntries(
                Object.entries(old.groups).map(([k, v]: [string, any]) => [k, v.filter((m: MemoryItem) => m.id !== id)])
              ),
            }
          : old
      );
      return { before };
    },
    onError: (e: any, _id, ctx) => {
      if (ctx?.before) qc.setQueryData(MEMORY_KEY(ws), ctx.before);
      Alert.alert(t("memory_header_title"), e?.message || t("error_generic"));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: MEMORY_KEY(ws) }),
  });

  const forgetAll = useMutation({
    mutationFn: () => forgetAllMemory(ws),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEMORY_KEY(ws) });
      qc.invalidateQueries({ queryKey: SUMMARY_KEY });
    },
    onError: (e: any) => Alert.alert(t("memory_header_title"), e?.message || t("error_generic")),
  });

  const refreshSummary = useMutation({
    mutationFn: rebuildMemorySummary,
    onSuccess: () => setTimeout(() => qc.invalidateQueries({ queryKey: SUMMARY_KEY }), 4000),
  });

  function confirmClearAll() {
    Alert.alert(t("memory_clear_all"), t("memory_clear_confirm"), [
      { text: t("prompt_cancel"), style: "cancel" },
      { text: t("memory_clear_all"), style: "destructive", onPress: () => forgetAll.mutate() },
    ]);
  }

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

  const summaryText = summary.data?.text?.trim() || "";

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.wrap, { paddingTop: insets.top, backgroundColor: colors.bg }, style]}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.backBtn} accessibilityLabel="Back">
            <Feather name="chevron-left" size={22} color={colors.textSecondary} />
          </Pressable>
          <Text style={[styles.headerTitle, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("memory_header_title")}</Text>
          <View style={{ width: 30 }} />
        </View>

        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + verticalScale(30) }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.card, { backgroundColor: colors.surfaceFloating }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.masterLabel, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("memory_reference_label")}</Text>
              <Text style={[styles.masterHint, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("memory_reference_hint")}</Text>
            </View>
            <Switch value={memoryEnabled} onValueChange={onToggleMemoryEnabled} />
          </View>

          {!ws && (
            <View style={[styles.card, styles.summaryCard, { backgroundColor: colors.surfaceFloating }]}>
              <View style={styles.summaryHead}>
                <Text style={[styles.masterLabel, { flex: 1, fontFamily: fontBold, color: colors.textPrimary }]}>
                  {t("memory_summary_title")}
                </Text>
                <Pressable
                  onPress={() => refreshSummary.mutate()}
                  disabled={refreshSummary.isPending}
                  hitSlop={8}
                  style={styles.refreshBtn}
                >
                  {refreshSummary.isPending ? (
                    <ActivityIndicator size="small" color={colors.textSecondary} />
                  ) : (
                    <Feather name="refresh-cw" size={14} color={colors.textSecondary} />
                  )}
                  <Text style={[styles.refreshText, { fontFamily: fontSemibold, color: colors.textSecondary }]}>
                    {t("memory_summary_refresh")}
                  </Text>
                </Pressable>
              </View>
              <Text style={[styles.summaryText, { fontFamily: fontRegular, color: summaryText ? colors.textSecondary : colors.textMuted }]}>
                {summary.isLoading ? "…" : summaryText || t("memory_summary_empty")}
              </Text>
            </View>
          )}

          {!memoryEnabled ? (
            <Text style={[styles.disabledHint, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("memory_disabled_hint")}</Text>
          ) : null}

          {memory.isLoading ? (
            <ActivityIndicator style={{ marginTop: verticalScale(24) }} color={colors.textSecondary} />
          ) : memory.isError ? (
            <View style={styles.center}>
              <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("memory_load_error")}</Text>
              <Pressable onPress={() => memory.refetch()} style={[styles.retryBtn, { borderColor: colors.border }]}>
                <Text style={[styles.retryText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("memory_retry")}</Text>
              </Pressable>
            </View>
          ) : items.length === 0 ? (
            <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>{t("memory_empty")}</Text>
          ) : (
            items.map((m, i) => (
              <Animated.View key={m.id} entering={stagger(i, 30)} exiting={exitFade} layout={glide} style={[styles.memoryRow, { backgroundColor: colors.surfaceFloating }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.memoryText, { fontFamily: fontRegular, color: colors.textPrimary }]}>{m.text}</Text>
                  {!!(m.detail || m.created_at) && (
                    <Text style={[styles.memoryDate, { fontFamily: fontRegular, color: colors.textMuted }]}>
                      {[m.detail, when(m.created_at, language)].filter(Boolean).join(" · ")}
                    </Text>
                  )}
                </View>
                <Pressable onPress={() => forgetOne.mutate(m.id)} hitSlop={10} accessibilityLabel={t("attach_remove")}>
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                </Pressable>
              </Animated.View>
            ))
          )}

          {items.length > 0 && (
            <Pressable onPress={confirmClearAll} style={styles.clearAllBtn} disabled={forgetAll.isPending}>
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(10),
    borderRadius: moderateScale(14),
    padding: moderateScale(14),
    marginBottom: moderateScale(12),
  },
  summaryCard: { flexDirection: "column", alignItems: "stretch" },
  summaryHead: { flexDirection: "row", alignItems: "center" },
  refreshBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  refreshText: { fontSize: moderateScale(12) },
  summaryText: { fontSize: moderateScale(12.5), lineHeight: moderateScale(19), marginTop: 6 },
  masterLabel: { fontSize: moderateScale(13.5) },
  masterHint: { fontSize: moderateScale(11.5), marginTop: 3, lineHeight: moderateScale(16) },
  list: { paddingHorizontal: moderateScale(14) },
  disabledHint: { fontSize: moderateScale(11.5), marginBottom: moderateScale(10), lineHeight: moderateScale(16) },
  center: { alignItems: "center" },
  empty: { fontSize: moderateScale(12.5), paddingVertical: moderateScale(20), textAlign: "center" },
  retryBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  retryText: { fontSize: moderateScale(12.5) },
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
