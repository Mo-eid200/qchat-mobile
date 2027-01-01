import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import Animated from "react-native-reanimated";
import { enterUp, glide } from "../../lib/motion";
import { StyleSheet } from "react-native";
import { useColors } from "../../constants/colors";
import { useBilling } from "../../context/BillingContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useBootstrapQuery } from "../../hooks/useBootstrapQuery";
import { useTranslation } from "../../i18n/useTranslation";
import { planTitle } from "../../lib/api/billing";
import { useAppFont } from "../../lib/useAppFont";

/** The active space's plan in Settings: name, how much is used, renewal, and the buttons to change it. */
export default function PlanCard() {
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { openPlans, openAddOns, canBuyAddOns, canPurchase, manageInStore } = useBilling();
  const { activeWorkspace } = useWorkspace();
  const { data } = useBootstrapQuery();

  const ws = activeWorkspace ? data?.workspaces.find((w) => w.id === activeWorkspace.id) : null;
  const sub = data?.subscription;
  const planName = planTitle(activeWorkspace ? ws?.planName : sub?.planName);
  const used = Math.max(0, Math.min(100, Math.round((activeWorkspace ? ws?.percentageUsed : sub?.percentageUsed) ?? 0)));
  const balance = activeWorkspace ? ws?.walletBalance ?? 0 : sub?.walletBalance ?? 0;
  const renewsAt = activeWorkspace ? ws?.renewsAt : sub?.renewsAt;
  const renews = renewsAt ? new Date(renewsAt) : null;
  const barColor = used >= 90 ? colors.destructive : used >= 70 ? "#f59e0b" : "#10b981";

  return (
    <Animated.View entering={enterUp()} style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { fontFamily: fontRegular, color: colors.textMuted }]}>
            {t("billing_your_plan")}
            {activeWorkspace ? ` · ${activeWorkspace.name}` : ""}
          </Text>
          <Text style={[styles.plan, { fontFamily: fontBold, color: colors.textPrimary }]}>{planName}</Text>
        </View>
        <View style={styles.balance}>
          <Feather name="zap" size={13} color="#fcd34d" />
          <Text style={[styles.balanceText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{Number(balance).toLocaleString()}</Text>
        </View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
        <Animated.View layout={glide} style={[styles.fill, { width: `${used}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={[styles.meta, { fontFamily: fontRegular, color: colors.textMuted }]}>
        {`${used}%`}
        {renews && !Number.isNaN(renews.getTime())
          ? `  ·  ${t("billing_renews").replace("{date}", renews.toLocaleDateString(language, { day: "numeric", month: "short" }))}`
          : ""}
      </Text>

      {(canPurchase || canBuyAddOns || manageInStore) && <View style={styles.actions}>
        {canPurchase && (
        <Pressable onPress={() => openPlans()} style={({ pressed }) => [styles.primary, pressed && { opacity: 0.88 }]}>
          <Text style={[styles.primaryText, { fontFamily: fontSemibold }]}>{t("billing_manage")}</Text>
        </Pressable>
        )}
        {canBuyAddOns && (
          <Pressable onPress={openAddOns} style={({ pressed }) => [styles.secondary, { borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
            <Text style={[styles.secondaryText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("billing_add_qpower")}</Text>
          </Pressable>
        )}
        {manageInStore && (
          <Pressable onPress={manageInStore} style={({ pressed }) => [styles.secondary, { borderColor: colors.border }, pressed && { opacity: 0.8 }]}>
            <Text style={[styles.secondaryText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>Google Play</Text>
          </Pressable>
        )}
      </View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, marginBottom: 18 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { fontSize: 12 },
  plan: { fontSize: 20, marginTop: 2 },
  balance: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(245,158,11,0.1)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  balanceText: { fontSize: 13 },
  track: { height: 6, borderRadius: 3, overflow: "hidden", marginTop: 14 },
  fill: { height: 6, borderRadius: 3 },
  meta: { fontSize: 11.5, marginTop: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  primary: { backgroundColor: "#ffffff", borderRadius: 12, paddingHorizontal: 16, height: 40, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#0b0f19", fontSize: 14 },
  secondary: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, height: 40, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontSize: 13.5 },
});
