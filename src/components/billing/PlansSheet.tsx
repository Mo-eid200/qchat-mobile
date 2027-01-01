import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator, Ink, planSymbol, PageLoader } from "@/components/ink";
import SlideModal from "../ui/SlideModal";
import { BackButton } from "../ui/Sheet";
import * as Linking from "expo-linking";
import Animated from "react-native-reanimated";
import { glide, PressableScale, stagger } from "../../lib/motion";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { TextInput } from "../ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";
import { useBootstrapQuery } from "../../hooks/useBootstrapQuery";
import { useTranslation } from "../../i18n/useTranslation";
import { getPlans, planTitle, plansOfKind, type Cycle, type Plan } from "../../lib/api/billing";
import { useAppFont } from "../../lib/useAppFont";

export type PlansKind = "personal" | "workspace";

export type PlanChoice = {
  plan: Plan;
  cycle: Cycle;
  kind: PlansKind;
  workspaceId?: string | null;
  newWorkspaceName?: string;
};

const fmt = (n?: number | null) => Number(n || 0).toLocaleString();

/**
 * Plans inside the app, like the website's plans panel: Personal or
 * Workspace, monthly or yearly, each plan with what it includes, the
 * current plan marked, and one button that starts the secure checkout.
 * Fits phones and tablets (content stays readable on wide screens).
 */
export default function PlansSheet({
  visible,
  initialKind = "personal",
  busy,
  error,
  onClose,
  onChoose,
  onAskAdmin,
  store,
}: {
  /** Google Play builds: personal plans only, at Play's own prices */
  store?: { prices: Record<number, { monthly?: { price: string }; yearly?: { price: string } }>; loading: boolean };
  visible: boolean;
  initialKind?: PlansKind;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onChoose: (choice: PlanChoice) => void;
  onAskAdmin: (workspaceId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const wide = width >= 700;

  const [kind, setKind] = useState<PlansKind>(initialKind);
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  const plansQuery = useQuery({ queryKey: ["billing-plans"], queryFn: getPlans, enabled: visible, staleTime: 5 * 60_000 });
  const bootstrap = useBootstrapQuery();
  const sub = bootstrap.data?.subscription;
  const workspaces = bootstrap.data?.workspaces ?? [];
  const adminWorkspaces = workspaces.filter((w) => w.role === "owner" || w.role === "admin");

  useEffect(() => {
    if (visible) {
      setKind(initialKind);
      setSelectedId(null);
      setNewName("");
    }
  }, [visible, initialKind]);

  useEffect(() => {
    if (kind === "workspace" && workspaceId === null) setWorkspaceId(workspaces[0]?.id ?? "new");
  }, [kind, workspaces, workspaceId]);

  const selectedWorkspace = workspaces.find((w) => w.id === workspaceId) ?? null;
  const canManageWorkspace = !selectedWorkspace || selectedWorkspace.role === "owner" || selectedWorkspace.role === "admin";
  const currentPlanId = kind === "personal" ? sub?.planId ?? null : selectedWorkspace?.planId ?? null;

  const allPlans = useMemo(() => plansOfKind(plansQuery.data ?? [], kind), [plansQuery.data, kind]);
  // Play: only the plans sold there for this cycle
  const plans = useMemo(
    () => (store ? allPlans.filter((p) => !!store.prices[p.id]?.[cycle]) : allPlans),
    [allPlans, store, cycle]
  );
  const hasYearly = store ? allPlans.some((p) => !!store.prices[p.id]?.yearly) : plans.some((p) => (p.yearly_price ?? 0) > 0);

  useEffect(() => {
    if (!plans.length) return;
    if (selectedId && plans.some((p) => p.id === selectedId)) return;
    const next = plans.find((p) => (p.monthly_price ?? 0) > 0 && p.id !== currentPlanId) ?? plans[0];
    setSelectedId(next.id);
  }, [plans, selectedId, currentPlanId]);

  const selected = plans.find((p) => p.id === selectedId) ?? null;
  const isEnterprise = !!selected && selected.name.toLowerCase() === "enterprise";
  const price = (p: Plan) => (cycle === "yearly" ? p.yearly_price : p.monthly_price) ?? 0;
  const currentPlan = plans.find((p) => p.id === currentPlanId);
  const isDowngrade = !!(selected && currentPlan && (selected.monthly_price ?? 0) < (currentPlan.monthly_price ?? 0));
  const savePct = useMemo(() => {
    if (store) return 0;
    const p = plans.find((x) => (x.monthly_price ?? 0) > 0 && (x.yearly_price ?? 0) > 0);
    if (!p) return 0;
    return Math.round((1 - (p.yearly_price ?? 0) / ((p.monthly_price ?? 0) * 12)) * 100);
  }, [plans, store]);

  const needsName = kind === "workspace" && workspaceId === "new";
  const ctaDisabled =
    busy ||
    !selected ||
    (selected.id === currentPlanId && !isEnterprise) ||
    (store ? !store.prices[selected.id]?.[cycle] : price(selected) === 0 && !isEnterprise) ||
    (needsName && newName.trim().length < 2);

  function submit() {
    if (!selected) return;
    if (isEnterprise) {
      Linking.openURL("mailto:sales@openqcore.com?subject=QChat%20Enterprise").catch(() => {});
      return;
    }
    if (kind === "workspace" && !canManageWorkspace && selectedWorkspace) {
      onAskAdmin(selectedWorkspace.id);
      return;
    }
    onChoose({
      plan: selected,
      cycle,
      kind,
      workspaceId: kind === "workspace" && workspaceId !== "new" ? workspaceId : null,
      newWorkspaceName: needsName ? newName.trim() : undefined,
    });
  }

  const cta = isEnterprise
    ? t("plans_contact_sales")
    : kind === "workspace" && !canManageWorkspace
      ? t("plans_ask_admin")
      : selected
        ? (isDowngrade ? t("plans_switch_to") : t("plans_upgrade_to")).replace("{plan}", selected.name)
        : "";

  return (
    <SlideModal visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <LinearGradient
          colors={["rgba(99,102,241,0.14)", "rgba(99,102,241,0)"]}
          style={styles.glow}
          pointerEvents="none"
        />
        <View style={[styles.header, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 14 }]}>
          <View style={[styles.inner, wide && styles.innerWide, styles.headerRow]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("plans_title")}</Text>
              <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]}>
                {kind === "personal" ? t("plans_sub_personal") : t("plans_sub_workspace")}
              </Text>
            </View>
            <BackButton onPress={onClose} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.inner, wide && styles.innerWide]}>
            {/* Personal / Workspace (Play sells personal plans only) */}
            {!store && <View style={[styles.tabs, { borderColor: colors.border, backgroundColor: colors.surfaceFloating }]}>
              {(["personal", "workspace"] as const).map((k) => {
                const on = kind === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => {
                      setKind(k);
                      setSelectedId(null);
                    }}
                    style={[styles.tab, on && { backgroundColor: colors.surfaceElevated }]}
                  >
                    <Feather name={k === "personal" ? "user" : "users"} size={15} color={on ? colors.textPrimary : colors.textMuted} />
                    <View>
                      <Text style={[styles.tabLabel, { fontFamily: fontSemibold, color: on ? colors.textPrimary : colors.textSecondary }]}>
                        {k === "personal" ? t("plans_tab_personal") : t("plans_tab_workspace")}
                      </Text>
                      <Text style={[styles.tabHint, { fontFamily: fontRegular, color: colors.textMuted }]}>
                        {k === "personal" ? t("plans_tab_personal_hint") : t("plans_tab_workspace_hint")}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>}

            {/* Monthly / Yearly */}
            {hasYearly && (
              <View style={styles.cycleRow}>
                {(["monthly", "yearly"] as const).map((c) => {
                  const on = cycle === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCycle(c)}
                      style={[styles.cycle, { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: on ? colors.textPrimary : "transparent" }]}
                    >
                      <Text style={[styles.cycleText, { fontFamily: fontSemibold, color: on ? colors.bg : colors.textSecondary }]}>
                        {c === "monthly" ? t("plans_monthly") : t("plans_yearly")}
                      </Text>
                      {c === "yearly" && savePct > 0 && (
                        <Text style={[styles.save, { fontFamily: fontSemibold }]}>{`${t("plans_save")} ${savePct}%`}</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Which workspace */}
            {kind === "workspace" && (
              <View style={{ marginBottom: 14 }}>
                <Text style={[styles.section, { fontFamily: fontSemibold, color: colors.textMuted }]}>{t("plans_which_workspace")}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {workspaces.map((w) => {
                    const on = workspaceId === w.id;
                    return (
                      <Pressable
                        key={w.id}
                        onPress={() => setWorkspaceId(w.id)}
                        style={[styles.wsChip, { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: colors.surfaceFloating }]}
                      >
                        <Text style={[styles.wsText, { fontFamily: fontSemibold, color: colors.textPrimary }]} numberOfLines={1}>
                          {w.name}
                        </Text>
                        {!!w.planName && <Text style={[styles.wsPlan, { fontFamily: fontRegular, color: colors.textMuted }]}>{planTitle(w.planName)}</Text>}
                      </Pressable>
                    );
                  })}
                  <Pressable
                    onPress={() => setWorkspaceId("new")}
                    style={[styles.wsChip, { borderColor: workspaceId === "new" ? colors.textPrimary : colors.border, borderStyle: "dashed" }]}
                  >
                    <Text style={[styles.wsText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>+ {t("plans_new_workspace")}</Text>
                  </Pressable>
                </ScrollView>
                {needsName && (
                  <TextInput
                    value={newName}
                    onChangeText={setNewName}
                    placeholder={t("plans_workspace_name")}
                    placeholderTextColor={colors.textDisabled}
                    style={[styles.nameInput, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surfaceFloating }]}
                    maxLength={60}
                  />
                )}
                {!canManageWorkspace && (
                  <Text style={[styles.note, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("plans_member_note")}</Text>
                )}
                {adminWorkspaces.length === 0 && workspaces.length > 0 && null}
              </View>
            )}

            {/* Plans */}
            {plansQuery.isLoading || store?.loading ? (
              <PageLoader style={{ marginVertical: 40 }} color={colors.textPrimary} />
            ) : plansQuery.isError || !plans.length ? (
              <Pressable onPress={() => plansQuery.refetch()} style={styles.center}>
                <Text style={[styles.note, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("plans_load_error")}</Text>
                <Text style={[styles.retry, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("memory_retry")}</Text>
              </Pressable>
            ) : (
              <View style={[styles.grid, wide && styles.gridWide]}>
                {plans.map((p, i) => {
                  const on = p.id === selectedId;
                  const current = p.id === currentPlanId;
                  const ent = p.name.toLowerCase() === "enterprise";
                  const popular = /^pro$/i.test(p.name) || /team/i.test(p.name);
                  return (
                    <Animated.View key={`${kind}-${p.id}`} entering={stagger(i)} layout={glide} style={wide ? styles.cardWide : undefined}>
                    <PressableScale
                      onPress={() => setSelectedId(p.id)}
                      scaleTo={0.985}
                      style={[
                        styles.card,
                        { backgroundColor: colors.surfaceFloating, borderColor: on ? colors.textPrimary : colors.border },
                        on && styles.cardOn,
                      ]}
                    >
                      <Ink name={planSymbol(p.name)} play size={64} color={colors.textPrimary} style={styles.planInk} />
                      <View style={styles.cardHead}>
                        <Text style={[styles.planName, { fontFamily: fontBold, color: colors.textPrimary }]}>{p.name}</Text>
                        {current ? (
                          <Text style={[styles.badge, styles.badgeCurrent, { fontFamily: fontSemibold }]}>{t("plans_current")}</Text>
                        ) : popular ? (
                          <Text style={[styles.badge, styles.badgePopular, { fontFamily: fontSemibold }]}>{t("plans_popular")}</Text>
                        ) : null}
                        <View style={{ flex: 1 }} />
                        <View style={[styles.radio, { borderColor: on ? colors.textPrimary : colors.border }]}>
                          {on && <View style={[styles.radioDot, { backgroundColor: colors.textPrimary }]} />}
                        </View>
                      </View>

                      {!ent && (
                        <Text style={[styles.price, { fontFamily: fontBold, color: colors.textPrimary }]}>
                          {store ? store.prices[p.id]?.[cycle]?.price ?? "" : `$${fmt(price(p))}`}
                          <Text style={[styles.per, { fontFamily: fontRegular, color: colors.textMuted }]}>
                            {cycle === "yearly" ? t("plans_per_year") : t("plans_per_month")}
                          </Text>
                        </Text>
                      )}

                      <View style={styles.perks}>
                        {(ent
                          ? [t("plans_ent_1"), t("plans_ent_2"), t("plans_ent_3")]
                          : [
                              `${fmt(p.monthly_credits)} ${t("plans_qpower_month")}`,
                              `${fmt(p.storage_gb)} ${t("plans_storage")}`,
                              ...(kind === "workspace" && p.seat_limit ? [`${fmt(p.seat_limit)} ${t("plans_seats")}`] : []),
                              ...(p.has_api ? [t("plans_api")] : []),
                              ...(p.has_priority_queue ? [t("plans_priority")] : []),
                            ]
                        ).map((line) => (
                          <View key={line} style={styles.perk}>
                            <Feather name="check" size={13} color="#6ee7b7" />
                            <Text style={[styles.perkText, { fontFamily: fontRegular, color: colors.textSecondary }]}>{line}</Text>
                          </View>
                        ))}
                      </View>
                    </PressableScale>
                    </Animated.View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Sticky action */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12, borderTopColor: colors.border, backgroundColor: colors.bg }]}>
          <View style={[styles.inner, wide && styles.innerWide]}>
            {error && <Text style={[styles.error, { fontFamily: fontRegular, color: colors.destructive }]}>{error}</Text>}
            <PressableScale
              onPress={submit}
              disabled={ctaDisabled}
              style={[styles.cta, { backgroundColor: isDowngrade ? colors.surfaceElevated : "#ffffff", opacity: ctaDisabled ? 0.45 : 1 }]}
            >
              {busy ? (
                <ActivityIndicator color="#0b0f19" />
              ) : (
                <Text style={[styles.ctaText, { fontFamily: fontSemibold, color: isDowngrade ? colors.textPrimary : "#0b0f19" }]}>{cta}</Text>
              )}
            </PressableScale>
            <View style={styles.secure}>
              <Feather name="lock" size={11} color={colors.textMuted} />
              <Text style={[styles.secureText, { fontFamily: fontRegular, color: colors.textMuted }]}>
                {store ? t("billing_play_note") : t("plans_secure_note")}
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SlideModal>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute", top: 0, left: 0, right: 0, height: 260 },
  inner: { width: "100%", paddingHorizontal: 20, alignSelf: "center" },
  innerWide: { maxWidth: 820 },
  header: { paddingBottom: 14 },
  headerRow: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 12 },
  title: { fontSize: 24, lineHeight: 30 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: 6, padding: 5, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, marginBottom: 14 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12 },
  tabLabel: { fontSize: 14 },
  tabHint: { fontSize: 11.5, marginTop: 1 },
  cycleRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  cycle: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  cycleText: { fontSize: 13 },
  save: { fontSize: 11, color: "#10b981" },
  section: { fontSize: 11.5, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 8 },
  wsChip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, maxWidth: 220 },
  wsText: { fontSize: 13.5 },
  wsPlan: { fontSize: 11, marginTop: 1 },
  nameInput: { marginTop: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  note: { fontSize: 12.5, lineHeight: 18, marginTop: 8 },
  center: { alignItems: "center", paddingVertical: 30 },
  retry: { fontSize: 13, marginTop: 8 },
  grid: { gap: 12 },
  gridWide: { flexDirection: "row", flexWrap: "wrap" },
  card: { borderWidth: 1, borderRadius: 18, padding: 16 },
  cardWide: { width: "48.8%" },
  cardOn: { shadowColor: "#fff", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  planInk: { marginStart: -4, marginBottom: 10 },
  planName: { fontSize: 17 },
  badge: { fontSize: 10.5, letterSpacing: 0.4, textTransform: "uppercase", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
  badgeCurrent: { color: "#6ee7b7", backgroundColor: "rgba(16,185,129,0.14)" },
  badgePopular: { color: "#fcd34d", backgroundColor: "rgba(245,158,11,0.14)" },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  price: { fontSize: 30, marginTop: 10 },
  per: { fontSize: 13 },
  perks: { marginTop: 12, gap: 7 },
  perk: { flexDirection: "row", alignItems: "center", gap: 8 },
  perkText: { fontSize: 13, flexShrink: 1 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  error: { fontSize: 12.5, marginBottom: 8, textAlign: "center" },
  cta: { height: 52, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  ctaText: { fontSize: 15.5 },
  secure: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, marginTop: 9 },
  secureText: { fontSize: 11.5 },
});
