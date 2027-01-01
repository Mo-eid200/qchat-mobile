import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator, PageLoader } from "@/components/ink";
import SlideModal from "../ui/SlideModal";
import { BackButton } from "../ui/Sheet";
import Animated from "react-native-reanimated";
import { stagger } from "../../lib/motion";
import { useQuery } from "@tanstack/react-query";
import { Platform, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { getAddonPacks, type AddonPack } from "../../lib/api/billing";
import { useAppFont } from "../../lib/useAppFont";

/** One-time Q-Power top-ups (paid plans only), bought like on the website. */
export default function AddOnsSheet({
  visible,
  busyId,
  error,
  onClose,
  onBuy,
  store,
}: {
  visible: boolean;
  busyId: number | null;
  error: string | null;
  onClose: () => void;
  onBuy: (pack: AddonPack) => void;
  /** Google Play builds: Play's own prices, and only the packs sold there */
  store?: { prices: Record<number, string>; loading: boolean };
}) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const packs = useQuery({ queryKey: ["billing-addons"], queryFn: getAddonPacks, enabled: visible, staleTime: 5 * 60_000 });

  return (
    <SlideModal visible={visible} onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.inner, width >= 700 && { maxWidth: 640 }, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 14 }]}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("addons_title")}</Text>
              <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("addons_subtitle")}</Text>
            </View>
            <BackButton onPress={onClose} />
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <View style={[styles.inner, width >= 700 && { maxWidth: 640 }]}>
            {error && <Text style={[styles.error, { fontFamily: fontRegular, color: colors.destructive }]}>{error}</Text>}
            {packs.isLoading || store?.loading ? (
              <PageLoader style={{ marginTop: 40 }} color={colors.textPrimary} />
            ) : (
              (packs.data ?? []).filter((p) => !store || !!store.prices[p.id]).map((p, i) => (
                <Animated.View key={p.id} entering={stagger(i)} style={[styles.row, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
                  <View style={styles.bolt}>
                    <Feather name="zap" size={17} color="#fcd34d" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { fontFamily: fontBold, color: colors.textPrimary }]}>{p.name}</Text>
                    <Text style={[styles.units, { fontFamily: fontRegular, color: colors.textSecondary }]}>
                      +{Number(p.units).toLocaleString()} Q-Power
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => onBuy(p)}
                    disabled={busyId !== null}
                    style={({ pressed }) => [styles.buy, { opacity: busyId !== null && busyId !== p.id ? 0.5 : pressed ? 0.85 : 1 }]}
                  >
                    {busyId === p.id ? (
                      <ActivityIndicator color="#0b0f19" size="small" />
                    ) : (
                      <Text style={[styles.buyText, { fontFamily: fontSemibold }]}>
                        {store ? store.prices[p.id] : `${(p.currency || "USD").toUpperCase() === "USD" ? "$" : ""}${Number(p.price).toLocaleString()}`}
                      </Text>
                    )}
                  </Pressable>
                </Animated.View>
              ))
            )}
            {store && !store.loading && (
              <Text style={[styles.storeNote, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("billing_play_addon_note")}</Text>
            )}
          </View>
        </ScrollView>
      </View>
    </SlideModal>
  );
}

const styles = StyleSheet.create({
  inner: { width: "100%", paddingHorizontal: 20, alignSelf: "center" },
  headerRow: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 12, paddingBottom: 18 },
  title: { fontSize: 24, lineHeight: 30 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  error: { fontSize: 12.5, marginBottom: 10 },
  storeNote: { fontSize: 12, lineHeight: 17, marginTop: 6, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 14, marginBottom: 10 },
  bolt: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(252,211,77,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 15.5 },
  units: { fontSize: 13, marginTop: 2 },
  buy: { backgroundColor: "#ffffff", borderRadius: 12, minWidth: 84, height: 40, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  buyText: { color: "#0b0f19", fontSize: 14.5 },
});
