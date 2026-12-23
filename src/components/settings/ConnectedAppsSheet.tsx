import { Feather } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { glide, stagger } from "../../lib/motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { APP_PLUGINS_RETURN, connectApp, disconnectApp, fetchMyPlugins, setPluginEnabled, type Plugin } from "../../lib/api/plugins";
import { useAppFont } from "../../lib/useAppFont";

export const PLUGINS_KEY = ["my-plugins"] as const;

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  github: "github",
  "hard-drive": "hard-drive",
  notebook: "book",
  hash: "hash",
  globe: "globe",
  "book-open": "book-open",
  "graduation-cap": "award",
  sigma: "percent",
  "cloud-sun": "cloud",
  link: "link",
  banknote: "dollar-sign",
  clock: "clock",
  image: "image",
  clapperboard: "film",
  "file-text": "file-text",
};

/**
 * Connected apps and built-in tools, like the website's Plugins page:
 * connect / disconnect GitHub, Google Drive, Notion and Slack (the sign-in
 * opens in a secure sheet and comes straight back to the app), and switch
 * built-in tools on or off for your chats.
 */
export default function ConnectedAppsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const plugins = useQuery({ queryKey: PLUGINS_KEY, queryFn: fetchMyPlugins, enabled: visible, staleTime: 60_000 });
  const apps = (plugins.data ?? []).filter((p) => p.kind === "connector");
  const tools = (plugins.data ?? []).filter((p) => p.kind === "built_in" && p.status !== "soon");

  const toggle = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => setPluginEnabled(id, enabled),
    onMutate: async ({ id, enabled }) => {
      const before = qc.getQueryData<Plugin[]>(PLUGINS_KEY);
      qc.setQueryData<Plugin[]>(PLUGINS_KEY, (old) => old?.map((p) => (p.id === id ? { ...p, enabled } : p)));
      return { before };
    },
    onError: (_e, _v, ctx) => ctx?.before && qc.setQueryData(PLUGINS_KEY, ctx.before),
  });

  async function connect(p: Plugin) {
    setBusyId(p.id);
    try {
      const url = await connectApp(p.id);
      const result = await WebBrowser.openAuthSessionAsync(url, APP_PLUGINS_RETURN);
      if (result.type === "success" && result.url) {
        const q = Linking.parse(result.url).queryParams ?? {};
        if (q.connected) Alert.alert(t("apps_title"), t("apps_done").replace("{app}", p.name));
        else if (q.connector_error) {
          const code = String(q.connector_error);
          Alert.alert(p.name, code === "DENIED" ? t("apps_err_denied") : code === "STATE_EXPIRED" ? t("apps_err_expired") : t("apps_err_generic"));
        }
      }
    } catch (e: any) {
      Alert.alert(p.name, e?.message || t("apps_err_generic"));
    } finally {
      setBusyId(null);
      qc.invalidateQueries({ queryKey: PLUGINS_KEY });
    }
  }

  function disconnect(p: Plugin) {
    Alert.alert(p.name, t("apps_disconnect_confirm").replace("{app}", p.name), [
      { text: t("prompt_cancel"), style: "cancel" },
      {
        text: t("apps_disconnect"),
        style: "destructive",
        onPress: async () => {
          setBusyId(p.id);
          try {
            await disconnectApp(p.id);
          } catch (e: any) {
            Alert.alert(p.name, e?.message || t("error_generic"));
          } finally {
            setBusyId(null);
            qc.invalidateQueries({ queryKey: PLUGINS_KEY });
          }
        },
      },
    ]);
  }

  const inner = [styles.inner, width >= 700 && { maxWidth: 680 }];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[inner, styles.headerRow, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 18 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("apps_title")}</Text>
            <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("apps_sub")}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={12} style={[styles.close, { backgroundColor: colors.surfaceFloating }]}>
            <Feather name="x" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
          <View style={inner}>
            {plugins.isLoading ? (
              <ActivityIndicator style={{ marginTop: 40 }} color={colors.textSecondary} />
            ) : plugins.isError ? (
              <Pressable onPress={() => plugins.refetch()} style={{ alignItems: "center", paddingVertical: 30 }}>
                <Text style={[styles.desc, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("error_generic")}</Text>
                <Text style={[styles.retry, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("memory_retry")}</Text>
              </Pressable>
            ) : (
              <>
                <Text style={[styles.section, { fontFamily: fontSemibold, color: colors.textMuted }]}>{t("apps_your_apps")}</Text>
                {apps.map((p, i) => {
                  const connected = p.status === "connected";
                  const notSetUp = p.status === "not_configured";
                  return (
                    <Animated.View key={p.id} entering={stagger(i)} layout={glide} style={[styles.row, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
                      <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
                        <Feather name={ICONS[p.icon] ?? "grid"} size={18} color={colors.textPrimary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.name, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{p.name}</Text>
                        <Text style={[styles.desc, { fontFamily: fontRegular, color: connected ? "#6ee7b7" : colors.textMuted }]} numberOfLines={2}>
                          {connected
                            ? p.account_name
                              ? t("apps_connected_as").replace("{name}", p.account_name)
                              : t("apps_connected")
                            : notSetUp
                              ? t("apps_not_set_up")
                              : p.description}
                        </Text>
                      </View>
                      {busyId === p.id ? (
                        <ActivityIndicator color={colors.textSecondary} />
                      ) : notSetUp ? null : connected ? (
                        <Pressable onPress={() => disconnect(p)} style={[styles.ghost, { borderColor: colors.border }]}>
                          <Text style={[styles.ghostText, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{t("apps_disconnect")}</Text>
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => connect(p)} style={styles.primary}>
                          <Text style={[styles.primaryText, { fontFamily: fontSemibold }]}>{t("apps_connect")}</Text>
                        </Pressable>
                      )}
                    </Animated.View>
                  );
                })}

                <Text style={[styles.section, { fontFamily: fontSemibold, color: colors.textMuted, marginTop: 22 }]}>{t("apps_tools")}</Text>
                {tools.map((p, i) => (
                  <Animated.View key={p.id} entering={stagger(apps.length + i)} style={[styles.row, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
                    <View style={[styles.icon, { backgroundColor: colors.surfaceElevated }]}>
                      <Feather name={ICONS[p.icon] ?? "tool"} size={17} color={colors.textPrimary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.name, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{p.name}</Text>
                      <Text style={[styles.desc, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={2}>
                        {p.description}
                        {p.price ? ` · ${p.price}` : ""}
                      </Text>
                    </View>
                    <Switch value={p.enabled !== false} onValueChange={(v) => toggle.mutate({ id: p.id, enabled: v })} />
                  </Animated.View>
                ))}
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inner: { width: "100%", paddingHorizontal: 20, alignSelf: "center" },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingBottom: 18 },
  title: { fontSize: 24, lineHeight: 30 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  section: { fontSize: 11.5, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 13, marginBottom: 9 },
  icon: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 15 },
  desc: { fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  retry: { fontSize: 13, marginTop: 8 },
  primary: { backgroundColor: "#ffffff", borderRadius: 11, paddingHorizontal: 14, height: 36, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#0b0f19", fontSize: 13.5 },
  ghost: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 11, paddingHorizontal: 12, height: 36, alignItems: "center", justifyContent: "center" },
  ghostText: { fontSize: 13 },
});
