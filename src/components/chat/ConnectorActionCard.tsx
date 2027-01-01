import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator } from "@/components/ink";
import { useViewer } from "../../context/ViewerContext";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { moderateScale, scale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import {
  cancelConnectorAction,
  confirmConnectorAction,
  getConnectorAction,
  type ConnectorAction,
} from "../../lib/api/plugins";
import { useAppFont } from "../../lib/useAppFont";

const PROVIDER: Record<string, { name: string; icon: keyof typeof Feather.glyphMap }> = {
  github: { name: "GitHub", icon: "github" },
  google_drive: { name: "Google Drive", icon: "hard-drive" },
  notion: { name: "Notion", icon: "book" },
  slack: { name: "Slack", icon: "hash" },
};

/** A change Quark prepared in a connected app (an issue, a message…): nothing
 *  happens there until you press Confirm. Same card as the website. */
export default function ConnectorActionCard({ action: initial }: { action: ConnectorAction }) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const viewer = useViewer();
  const [a, setA] = useState<ConnectorAction>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // a saved chat may hold an action that was confirmed since
  useEffect(() => {
    getConnectorAction(initial.id).then(setA).catch(() => {});
  }, [initial.id]);

  async function run(fn: (id: string) => Promise<ConnectorAction>) {
    setBusy(true);
    setError(null);
    try {
      setA(await fn(a.id));
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  const p = PROVIDER[a.provider] ?? { name: a.provider, icon: "link" as const };
  const statusText: Record<string, string> = {
    done: t("action_done"),
    cancelled: t("action_cancelled"),
    expired: t("action_expired"),
    failed: t("action_failed"),
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
          <Feather name={p.icon} size={16} color={colors.textPrimary} />
        </View>
        <Text style={[styles.provider, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{p.name}</Text>
        <View style={{ flex: 1 }} />
        {a.status === "running" && <ActivityIndicator size="small" color={colors.textSecondary} />}
        {statusText[a.status] && (
          <Text style={[styles.badge, { fontFamily: fontSemibold, color: a.status === "done" ? "#6ee7b7" : a.status === "failed" ? colors.destructive : colors.textMuted }]}>
            {statusText[a.status]}
          </Text>
        )}
      </View>
      <Text style={[styles.summary, { fontFamily: fontRegular, color: colors.textPrimary }]}>{a.summary}</Text>
      {!!(a.error || error) && <Text style={[styles.error, { fontFamily: fontRegular, color: colors.destructive }]}>{error || a.error}</Text>}

      {a.status === "pending" && (
        <View style={styles.actions}>
          <Pressable onPress={() => run(confirmConnectorAction)} disabled={busy} style={[styles.confirm, { opacity: busy ? 0.6 : 1 }]}>
            {busy ? <ActivityIndicator color="#0b0f19" size="small" /> : <Text style={[styles.confirmText, { fontFamily: fontSemibold }]}>{t("action_confirm")}</Text>}
          </Pressable>
          <Pressable onPress={() => run(cancelConnectorAction)} disabled={busy} style={[styles.cancel, { borderColor: colors.border }]}>
            <Text style={[styles.cancelText, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{t("prompt_cancel")}</Text>
          </Pressable>
        </View>
      )}
      {a.status === "done" && a.result?.url && (
        <Pressable onPress={() => viewer.openWeb(a.result!.url!, p.name)} style={styles.link}>
          <Feather name="external-link" size={13} color={colors.accentBlue} />
          <Text style={[styles.linkText, { fontFamily: fontSemibold, color: colors.accentBlue }]}>{t("action_open")}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: moderateScale(16), padding: moderateScale(14), marginBottom: moderateScale(10), maxWidth: scale(340), width: "100%" },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  icon: { width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  provider: { fontSize: moderateScale(12.5) },
  badge: { fontSize: moderateScale(11.5) },
  summary: { fontSize: moderateScale(14), lineHeight: moderateScale(20), marginTop: 10 },
  error: { fontSize: moderateScale(12), marginTop: 6 },
  actions: { flexDirection: "row", gap: 8, marginTop: 12 },
  confirm: { backgroundColor: "#ffffff", borderRadius: 11, paddingHorizontal: 16, height: 38, alignItems: "center", justifyContent: "center", minWidth: 96 },
  confirmText: { color: "#0b0f19", fontSize: moderateScale(13.5) },
  cancel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 11, paddingHorizontal: 14, height: 38, alignItems: "center", justifyContent: "center" },
  cancelText: { fontSize: moderateScale(13) },
  link: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  linkText: { fontSize: moderateScale(13) },
});
