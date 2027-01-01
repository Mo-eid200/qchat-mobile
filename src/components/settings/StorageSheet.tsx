import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator, PageLoader } from "@/components/ink";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { useColors } from "../../constants/colors";
import { useAccent } from "../../context/AccentContext";
import { useBilling } from "../../context/BillingContext";
import { useViewer } from "../../context/ViewerContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useTranslation } from "../../i18n/useTranslation";
import {
  deleteStorageFiles,
  formatBytes,
  STORAGE_KINDS,
  storageFiles,
  storageUsage,
  type StorageFile,
  type StorageKind,
} from "../../lib/api/storage";
import * as haptics from "../../lib/haptics";
import { useAppFont } from "../../lib/useAppFont";
import { Group, Row, Sheet } from "../ui/Sheet";

// =====================================================================
// Storage, like the website's Library: how much space the account uses,
// every image, video and file Quark made or kept, and deleting what you
// no longer need to free space. Memory has its own manager, opened from
// here. Follows the active space (personal or the workspace's shared one).
// =====================================================================

const KIND_ICON: Record<StorageKind, keyof typeof Feather.glyphMap> = {
  image: "image",
  video: "film",
  document: "file-text",
  knowledge: "book-open",
  file: "paperclip",
  forge: "code",
};
const KIND_COLOR: Record<StorageKind, string> = {
  image: "#4a90e2",
  video: "#a78bfa",
  document: "#E8734A",
  knowledge: "#34d399",
  file: "#f5c542",
  forge: "#f472b6",
};
const PAGE = 60;

export default function StorageSheet({
  visible,
  onClose,
  onOpenMemory,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenMemory?: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const { accentColor } = useAccent();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const viewer = useViewer();
  const billing = useBilling();
  const qc = useQueryClient();
  const { activeWorkspace } = useWorkspace();
  const scope = useMemo(() => ({ workspaceId: activeWorkspace?.id ?? null }), [activeWorkspace?.id]);
  const scopeKey = activeWorkspace?.id ?? "personal";

  const [kind, setKind] = useState<StorageKind | null>(null);
  const [sort, setSort] = useState<"newest" | "largest">("newest");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Record<string, StorageFile>>({});
  const [deleting, setDeleting] = useState(false);

  const usage = useQuery({ queryKey: ["storage-usage", scopeKey], queryFn: () => storageUsage(scope), enabled: visible });
  const files = useInfiniteQuery({
    queryKey: ["storage-files", scopeKey, kind, sort],
    queryFn: ({ pageParam }) => storageFiles({ kind: kind ?? undefined, sort, offset: pageParam, limit: PAGE }, scope),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0);
      return loaded < last.total && last.items.length ? loaded : undefined;
    },
    enabled: visible,
  });

  const items = useMemo(() => {
    const seen = new Set<string>();
    return (files.data?.pages ?? []).flatMap((p) => p.items).filter((f) => (seen.has(f.id) ? false : (seen.add(f.id), true)));
  }, [files.data]);
  const images = items.filter((f) => f.kind === "image" && f.url);
  const others = items.filter((f) => !(f.kind === "image" && f.url));
  const nSelected = Object.keys(selected).length;
  const selectedBytes = Object.values(selected).reduce((a, f) => a + f.bytes, 0);

  const u = usage.data;
  const pct = u?.limit_bytes ? Math.min(100, Math.max(0, u.percent)) : 0;
  const barColor = u?.state === "full" ? colors.destructive : u?.state === "near" ? "#f5c542" : accentColor;
  const inner = Math.min(width, 660) - 40;
  const cell = (inner - 3 * 6) / 4;

  function close() {
    setSelecting(false);
    setSelected({});
    onClose();
  }

  function pick(f: StorageFile) {
    if (!f.deletable) {
      Alert.alert(t("storage_title"), t("storage_forge_hint"));
      return;
    }
    haptics.select();
    setSelected((s) => {
      const next = { ...s };
      if (next[f.id]) delete next[f.id];
      else next[f.id] = f;
      return next;
    });
  }

  function press(f: StorageFile) {
    if (selecting) return pick(f);
    if (f.kind === "image" && f.url) viewer.openImage(f.url);
    else if (f.url) viewer.open(f.url, f.name);
    else if (f.kind === "forge") Alert.alert(f.name, t("storage_forge_hint"));
  }

  function longPress(f: StorageFile) {
    if (!f.deletable) return;
    setSelecting(true);
    pick(f);
  }

  function confirmDelete() {
    const ids = Object.keys(selected);
    if (!ids.length) return;
    Alert.alert(
      t("storage_delete"),
      t("storage_delete_confirm").replace("{n}", String(ids.length)).replace("{s}", formatBytes(selectedBytes)),
      [
        { text: t("prompt_cancel"), style: "cancel" },
        {
          text: t("storage_delete"),
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              const res = await deleteStorageFiles(ids, scope);
              qc.setQueryData(["storage-usage", scopeKey], res.usage);
              setSelected({});
              setSelecting(false);
              await qc.invalidateQueries({ queryKey: ["storage-files", scopeKey] });
              haptics.success();
              Alert.alert(t("storage_title"), t("storage_freed").replace("{s}", formatBytes(res.freed_bytes)));
            } catch (e: any) {
              Alert.alert(t("storage_title"), e?.message || t("error_generic"));
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  }

  const chip = (label: string, on: boolean, onPress: () => void, key: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: on ? accentColor : colors.border, backgroundColor: on ? `${accentColor}22` : colors.surfaceFloating },
      ]}
    >
      <Text style={{ fontFamily: fontSemibold, fontSize: 12.5, color: on ? colors.textPrimary : colors.textMuted }}>{label}</Text>
    </Pressable>
  );

  const footer = selecting ? (
    <View style={styles.footerRow}>
      <Pressable
        onPress={() => {
          setSelecting(false);
          setSelected({});
        }}
        style={[styles.footBtn, { borderColor: colors.border }]}
      >
        <Text style={{ fontFamily: fontSemibold, color: colors.textPrimary, fontSize: 14.5 }}>{t("prompt_cancel")}</Text>
      </Pressable>
      <Pressable
        onPress={confirmDelete}
        disabled={!nSelected || deleting}
        style={[styles.footBtn, { flex: 1.6, backgroundColor: colors.destructive, borderColor: colors.destructive, opacity: nSelected ? 1 : 0.45 }]}
      >
        {deleting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={{ fontFamily: fontSemibold, color: "#fff", fontSize: 14.5 }}>
            {nSelected ? `${t("storage_delete")} · ${nSelected} · ${formatBytes(selectedBytes)}` : t("storage_pick")}
          </Text>
        )}
      </Pressable>
    </View>
  ) : undefined;

  return (
    <Sheet
      visible={visible}
      title={t("storage_title")}
      subtitle={activeWorkspace ? t("storage_workspace_hint").replace("{w}", activeWorkspace.name) : undefined}
      onClose={close}
      footer={footer}
    >
      {/* ── usage ─────────────────────────────────────────────── */}
      <View style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
        {usage.isLoading || !u ? (
          <PageLoader size={48} color={colors.textPrimary} style={{ paddingVertical: 14 }} />
        ) : (
          <>
            <Text style={{ fontFamily: fontBold, fontSize: 26, color: colors.textPrimary }}>
              {formatBytes(u.used_bytes)}
              <Text style={{ fontFamily: fontRegular, fontSize: 15, color: colors.textMuted }}>
                {"  "}
                {u.limit_bytes ? t("storage_of").replace("{l}", formatBytes(u.limit_bytes)) : t("storage_unlimited")}
              </Text>
            </Text>
            {/* the bar shows each kind's share in its own color */}
            <View style={[styles.bar, { backgroundColor: colors.border }]}>
              {u.limit_bytes ? (
                STORAGE_KINDS.map((k) => {
                  const b = u.by_kind[k] ?? 0;
                  if (!b) return null;
                  const w = (b / u.limit_bytes!) * 100;
                  return <View key={k} style={{ width: `${Math.min(100, w)}%`, backgroundColor: u.state === "ok" ? KIND_COLOR[k] : barColor, height: "100%" }} />;
                })
              ) : (
                <View style={{ width: "100%", backgroundColor: `${accentColor}55`, height: "100%" }} />
              )}
            </View>
            <View style={styles.legend}>
              {STORAGE_KINDS.filter((k) => (u.by_kind[k] ?? 0) > 0).map((k) => (
                <View key={k} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: KIND_COLOR[k] }]} />
                  <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted }}>
                    {t(`kind_${k}` as any)} · {formatBytes(u.by_kind[k])}
                  </Text>
                </View>
              ))}
            </View>
            {u.limit_bytes ? (
              <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted, marginTop: 8 }}>
                {t("storage_files").replace("{n}", String(u.files))} · {pct}%
              </Text>
            ) : null}
            {u.state !== "ok" && (
              <View style={[styles.warn, { borderColor: barColor }]}>
                <Feather name="alert-triangle" size={15} color={barColor} />
                <Text style={{ flex: 1, fontFamily: fontRegular, fontSize: 12.5, lineHeight: 18, color: colors.textPrimary }}>
                  {t(u.state === "full" ? "storage_full" : "storage_near")}
                </Text>
                {billing.canPurchase && (
                  <Pressable onPress={() => billing.openPlans()} hitSlop={8}>
                    <Text style={{ fontFamily: fontSemibold, fontSize: 12.5, color: accentColor }}>{t("storage_upgrade")}</Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}
      </View>

      {/* ── memory (its own manager) ─────────────────────────── */}
      {onOpenMemory && (
        <Group hint={t("storage_memory_hint")}>
          <Row label={t("storage_memory")} onPress={onOpenMemory} last />
        </Group>
      )}

      {/* ── filters ───────────────────────────────────────────── */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {chip(t("storage_all"), kind === null, () => setKind(null), "all")}
        {STORAGE_KINDS.map((k) => chip(t(`kind_${k}` as any), kind === k, () => setKind(k), k))}
      </ScrollView>
      <View style={styles.toolbar}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {chip(t("storage_newest"), sort === "newest", () => setSort("newest"), "newest")}
          {chip(t("storage_largest"), sort === "largest", () => setSort("largest"), "largest")}
        </View>
        {!!items.length && (
          <Pressable
            onPress={() => {
              setSelecting((v) => !v);
              setSelected({});
            }}
            hitSlop={8}
          >
            <Text style={{ fontFamily: fontSemibold, fontSize: 13.5, color: accentColor }}>
              {selecting ? t("prompt_cancel") : t("storage_select")}
            </Text>
          </Pressable>
        )}
      </View>
      {selecting && (
        <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted, marginBottom: 10, marginHorizontal: 2 }}>
          {t("storage_select_hint")}
        </Text>
      )}

      {/* ── files ─────────────────────────────────────────────── */}
      {files.isLoading ? (
        <PageLoader color={colors.textPrimary} style={{ paddingVertical: 30 }} />
      ) : files.isError ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.destructive }]}>
          {(files.error as any)?.message || t("error_generic")}
        </Text>
      ) : !items.length ? (
        <View style={{ alignItems: "center", paddingVertical: 34, gap: 8 }}>
          <Feather name={kind ? KIND_ICON[kind] : "inbox"} size={26} color={colors.textMuted} />
          <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("storage_empty")}</Text>
        </View>
      ) : (
        <>
          {!!images.length && (
            <View style={styles.grid}>
              {images.map((f) => {
                const on = !!selected[f.id];
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => press(f)}
                    onLongPress={() => longPress(f)}
                    style={[styles.cell, { width: cell, height: cell, borderColor: on ? accentColor : "transparent" }]}
                    accessibilityLabel={f.name}
                  >
                    <Image source={{ uri: f.url! }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={f.id} />
                    {sort === "largest" && (
                      <View style={styles.size}>
                        <Text style={{ fontFamily: fontSemibold, fontSize: 10, color: "#fff" }}>{formatBytes(f.bytes)}</Text>
                      </View>
                    )}
                    {selecting && (
                      <View style={[styles.check, { backgroundColor: on ? accentColor : "rgba(0,0,0,0.45)", borderColor: "#fff" }]}>
                        {on && <Feather name="check" size={12} color="#fff" />}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {!!others.length && (
            <View style={[styles.list, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
              {others.map((f, i) => {
                const on = !!selected[f.id];
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => press(f)}
                    onLongPress={() => longPress(f)}
                    style={({ pressed }) => [
                      styles.fileRow,
                      i < others.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <View style={[styles.fileIcon, { backgroundColor: `${KIND_COLOR[f.kind]}22` }]}>
                      <Feather name={KIND_ICON[f.kind]} size={16} color={KIND_COLOR[f.kind]} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ fontFamily: fontSemibold, fontSize: 14, color: colors.textPrimary }}>
                        {f.name || t(`kind_${f.kind}` as any)}
                      </Text>
                      <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                        {formatBytes(f.bytes)}
                        {f.created_at ? ` · ${new Date(f.created_at).toLocaleDateString()}` : ""}
                        {!f.deletable ? ` · ${t("kind_forge")}` : ""}
                      </Text>
                    </View>
                    {selecting ? (
                      f.deletable ? (
                        <View style={[styles.checkInline, { borderColor: on ? accentColor : colors.textMuted, backgroundColor: on ? accentColor : "transparent" }]}>
                          {on && <Feather name="check" size={12} color="#fff" />}
                        </View>
                      ) : (
                        <Feather name="lock" size={14} color={colors.textMuted} />
                      )
                    ) : (
                      f.url && <Feather name="chevron-right" size={16} color={colors.textMuted} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {files.hasNextPage && (
            <Pressable onPress={() => files.fetchNextPage()} disabled={files.isFetchingNextPage} style={styles.more}>
              {files.isFetchingNextPage ? (
                <ActivityIndicator color={colors.textMuted} />
              ) : (
                <Text style={{ fontFamily: fontSemibold, fontSize: 13.5, color: accentColor }}>{t("storage_load_more")}</Text>
              )}
            </Pressable>
          )}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, marginBottom: 20 },
  bar: { height: 10, borderRadius: 5, overflow: "hidden", flexDirection: "row", marginTop: 12, gap: 2 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  warn: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 12 },
  chips: { gap: 6, paddingBottom: 10 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  toolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 16 },
  cell: { borderRadius: 10, overflow: "hidden", borderWidth: 2, backgroundColor: "rgba(127,127,127,0.12)" },
  size: { position: "absolute", left: 4, bottom: 4, backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  check: { position: "absolute", top: 5, right: 5, width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  checkInline: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  list: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, marginBottom: 12 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  fileIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  empty: { fontSize: 13.5, textAlign: "center" },
  more: { alignItems: "center", paddingVertical: 14 },
  footerRow: { flexDirection: "row", gap: 10 },
  footBtn: { flex: 1, height: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", borderWidth: StyleSheet.hairlineWidth },
});
