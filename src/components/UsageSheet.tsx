import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { useBilling } from "../context/BillingContext";
import { useTranslation } from "../i18n/useTranslation";
import type { UsageToday } from "../lib/api/usage";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";
import { PressableScale } from "../lib/motion";

function fmt(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(String(v)), template);
}

export function formatReset(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.max(1, Math.round((seconds % 3600) / 60));
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** Details behind the usage ring: what's left today or this month, and what to do about it. */
export default function UsageSheet({ visible, onClose, usage }: { visible: boolean; onClose: () => void; usage?: UsageToday | null }) {
  const colors = useColors();
  const { t } = useTranslation();
  const { openPlans, openAddOns, canBuyAddOns, canPurchase } = useBilling();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  if (!usage) return null;

  const isFree = usage.plan === "free";
  const left = Math.max(0, usage.free_limit - usage.free_used);
  const pct = Math.round(usage.percent_left);
  const barLeft = isFree ? (usage.free_limit ? left / usage.free_limit : 0) : pct / 100;

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("usage_title")}</Text>
        {usage.plan === "dev" ? (
          <Text style={[styles.line, { fontFamily: fontRegular, color: colors.textSecondary }]}>{t("usage_unlimited")}</Text>
        ) : (
          <>
            <Text style={[styles.line, { fontFamily: fontSemibold, color: colors.textPrimary }]}>
              {isFree ? fmt(t("usage_free_left"), { n: left, limit: usage.free_limit }) : fmt(t("usage_paid_left"), { pct })}
            </Text>
            <View style={[styles.track, { backgroundColor: `${colors.textPrimary}14` }]}>
              <View style={[styles.fill, { width: `${Math.max(2, barLeft * 100)}%`, backgroundColor: barLeft < 0.15 ? "#FFB020" : "#8A00FF" }]} />
            </View>
            {!isFree && (usage.addon_balance ?? 0) > 0 && (
              <Text style={[styles.small, { fontFamily: fontRegular, color: colors.textSecondary }]}>
                {fmt(t("usage_addon_left"), { n: (usage.addon_balance ?? 0).toLocaleString() })}
              </Text>
            )}
            {!isFree && usage.paid_limit > 0 && (
              <Text style={[styles.small, { fontFamily: fontRegular, color: colors.textMuted }]}>
                {fmt(t("usage_fair_use"), { n: usage.paid_used, limit: usage.paid_limit })}
              </Text>
            )}
            {(isFree || usage.paid_limit > 0) && (
              <Text style={[styles.small, { fontFamily: fontRegular, color: colors.textMuted }]}>
                {fmt(t("usage_resets"), { time: formatReset(usage.resets_in) })}
              </Text>
            )}
            <View style={styles.actions}>
              {canPurchase && (
              <PressableScale
                onPress={() => {
                  onClose();
                  openPlans();
                }}
                style={[styles.btn, { backgroundColor: colors.textPrimary }]}
              >
                <Feather name="arrow-up-circle" size={moderateScale(15)} color={colors.surface} />
                <Text style={[styles.btnText, { fontFamily: fontSemibold, color: colors.surface }]}>{t("limit_upgrade")}</Text>
              </PressableScale>
              )}
              {!isFree && canBuyAddOns && (
                <PressableScale
                  onPress={() => {
                    onClose();
                    openAddOns();
                  }}
                  style={[styles.btn, { backgroundColor: colors.surfaceFloating }]}
                >
                  <Feather name="zap" size={moderateScale(15)} color="#fcd34d" />
                  <Text style={[styles.btnText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("addons_title")}</Text>
                </PressableScale>
              )}
            </View>
          </>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18, gap: 10 },
  title: { fontSize: moderateScale(17) },
  line: { fontSize: moderateScale(14.5) },
  small: { fontSize: moderateScale(12.5) },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  actions: { flexDirection: "row", gap: 10, marginTop: 6, flexWrap: "wrap" },
  btn: { flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  btnText: { fontSize: moderateScale(13.5) },
});
