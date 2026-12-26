import { Feather } from "@expo/vector-icons";
import { PressableScale } from "../../lib/motion";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";

import { useBilling } from "../../context/BillingContext";

/**
 * A limit was reached (today's free messages, or Q-Power ran out): a calm
 * card with what happened, what a plan unlocks, and one clear Upgrade button.
 */
export default function LimitCard({ message }: { message: string }) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const { openPlans, openAddOns, canBuyAddOns, canPurchase } = useBilling();

  const wallet = /q-?power|balance|wallet/i.test(message);
  const title = wallet ? t("limit_wallet_title") : t("limit_free_title");
  const body = wallet ? t("limit_wallet_body") : t("limit_free_body");
  const perks = [t("limit_perk_messages"), t("limit_perk_models"), t("limit_perk_tools")];

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
      <LinearGradient
        colors={["rgba(251,191,36,0.16)", "rgba(251,191,36,0)"]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.9 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.head}>
        <View style={styles.bolt}>
          <Feather name="zap" size={moderateScale(17)} color="#fcd34d" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{title}</Text>
          <Text style={[styles.body, { fontFamily: fontRegular, color: colors.textSecondary }]}>{body}</Text>
        </View>
      </View>

      <View style={styles.perks}>
        {perks.map((p) => (
          <View key={p} style={styles.perk}>
            <Feather name="check" size={moderateScale(13)} color="#6ee7b7" />
            <Text style={[styles.perkText, { fontFamily: fontRegular, color: colors.textSecondary }]}>{p}</Text>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        {canPurchase && (
        <PressableScale onPress={() => openPlans()} style={styles.cta} accessibilityRole="button">
          <Feather name="zap" size={moderateScale(15)} color="#0b0f19" />
          <Text style={[styles.ctaText, { fontFamily: fontSemibold }]}>{t("limit_upgrade")}</Text>
        </PressableScale>
        )}
        {canBuyAddOns && (
          <Pressable
            onPress={openAddOns}
            style={({ pressed }) => [styles.secondary, { borderColor: colors.border }, pressed && { opacity: 0.8 }]}
            accessibilityRole="button"
          >
            <Text style={[styles.secondaryText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("billing_add_qpower")}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: moderateScale(18),
    borderWidth: StyleSheet.hairlineWidth,
    padding: moderateScale(16),
    marginBottom: verticalScale(18),
    width: "100%",
    maxWidth: scale(340),
  },
  head: { flexDirection: "row", gap: scale(12), alignItems: "flex-start" },
  bolt: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(11),
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(252,211,77,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: moderateScale(15), lineHeight: moderateScale(21) },
  body: { fontSize: moderateScale(13), lineHeight: moderateScale(19), marginTop: 2 },
  perks: { marginTop: verticalScale(12), gap: verticalScale(6) },
  perk: { flexDirection: "row", alignItems: "center", gap: scale(6) },
  perkText: { fontSize: moderateScale(12.5) },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: scale(8), marginTop: verticalScale(14) },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: moderateScale(12),
    paddingHorizontal: moderateScale(14),
    height: moderateScale(42),
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontSize: moderateScale(13.5) },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(7),
    backgroundColor: "#ffffff",
    borderRadius: moderateScale(12),
    paddingHorizontal: moderateScale(16),
    height: moderateScale(42),
  },
  ctaText: { color: "#0b0f19", fontSize: moderateScale(14) },
});
