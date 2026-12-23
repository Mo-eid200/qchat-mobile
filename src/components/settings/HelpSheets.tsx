import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WebView from "react-native-webview";
import { useColors } from "../../constants/colors";
import { helpArticles } from "../../content/help";
import { useTranslation } from "../../i18n/useTranslation";
import { apiRequest } from "../../lib/api/client";
import { enterFade, stagger } from "../../lib/motion";
import { useAppFont } from "../../lib/useAppFont";
import { Button, Field, Group, Note, Sheet } from "../ui/Sheet";

/* ── Help center ─────────────────────────────────────────────────── */

export function HelpCenterSheet({ visible, onClose, onContact }: { visible: boolean; onClose: () => void; onContact: () => void }) {
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => {
    const all = helpArticles(language);
    const s = q.trim().toLowerCase();
    return s ? all.filter((a) => (a.q + " " + a.a).toLowerCase().includes(s)) : all;
  }, [language, q]);

  return (
    <Sheet visible={visible} title={t("help_title")} subtitle={t("help_sub")} onClose={onClose}>
      <View style={[styles.search, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
        <Feather name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t("help_search")}
          placeholderTextColor={colors.textDisabled}
          style={[styles.searchInput, { fontFamily: fontRegular, color: colors.textPrimary }]}
        />
      </View>
      <Animated.View entering={enterFade(60)}>
      {items.map((a) => {
        const isOpen = open === a.id;
        return (
          <View key={a.id} style={[styles.item, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
            <Pressable onPress={() => setOpen(isOpen ? null : a.id)} style={styles.itemHead}>
              <Text style={[styles.itemQ, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{a.q}</Text>
              <Feather name={isOpen ? "minus" : "plus"} size={16} color={colors.textMuted} />
            </Pressable>
            {isOpen && (
              <Animated.Text entering={enterFade()} style={[styles.itemA, { fontFamily: fontRegular, color: colors.textSecondary }]}>
                {a.a}
              </Animated.Text>
            )}
          </View>
        );
      })}
      </Animated.View>
      <View style={{ marginTop: 14 }}>
        <Note text={t("help_still")} />
        <Button kind="secondary" label={t("help_contact")} onPress={onContact} />
      </View>
    </Sheet>
  );
}

/* ── What's new ───────────────────────────────────────────────────── */

type Entry = { id: string; date: string; title: string; products: string[]; types: string[]; summary: string; notes: string[] };

async function fetchChangelog(): Promise<Entry[]> {
  const res = await fetch("https://www.openqcore.com/api/changelog/json");
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  return Array.isArray(data?.entries) ? data.entries : [];
}

const TYPE_COLOR: Record<string, string> = { new: "#6ee7b7", improved: "#93c5fd", fixed: "#fcd34d", security: "#fca5a5" };

export function WhatsNewSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const q = useQuery({ queryKey: ["changelog"], queryFn: fetchChangelog, enabled: visible, staleTime: 60 * 60_000 });

  return (
    <Sheet visible={visible} title={t("whatsnew_title")} subtitle={t("whatsnew_sub")} onClose={onClose}>
      {q.isLoading ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.textSecondary} />
      ) : q.isError ? (
        <Pressable onPress={() => q.refetch()} style={{ alignItems: "center", paddingVertical: 30 }}>
          <Note text={t("error_generic")} />
          <Text style={{ fontFamily: fontSemibold, color: colors.textPrimary }}>{t("memory_retry")}</Text>
        </Pressable>
      ) : (
        (q.data ?? []).map((e, i) => (
          <Animated.View key={e.id} entering={stagger(i)} style={[styles.entry, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
            <View style={styles.entryHead}>
              <Text style={[styles.entryDate, { fontFamily: fontRegular, color: colors.textMuted }]}>
                {new Date(`${e.date}T12:00:00Z`).toLocaleDateString(language, { day: "numeric", month: "long", year: "numeric" })}
              </Text>
              {e.types.map((ty) => (
                <Text key={ty} style={[styles.tag, { fontFamily: fontSemibold, color: TYPE_COLOR[ty] ?? colors.textMuted }]}>{ty}</Text>
              ))}
            </View>
            <Text style={[styles.entryTitle, { fontFamily: fontBold, color: colors.textPrimary }]}>{e.title}</Text>
            <Text style={[styles.entrySummary, { fontFamily: fontRegular, color: colors.textSecondary }]}>{e.summary}</Text>
            {e.notes.map((n) => (
              <View key={n} style={styles.note}>
                <View style={[styles.dot, { backgroundColor: colors.textMuted }]} />
                <Text style={[styles.noteText, { fontFamily: fontRegular, color: colors.textSecondary }]}>{n}</Text>
              </View>
            ))}
          </Animated.View>
        ))
      )}
    </Sheet>
  );
}

/* ── Contact us ───────────────────────────────────────────────────── */

const DEPARTMENTS = ["general", "technical", "billing", "security", "sales"] as const;

export function ContactSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontSemibold = useAppFont("semibold");
  const [dept, setDept] = useState<(typeof DEPARTMENTS)[number]>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const r = await apiRequest<{ ticket_number: string }>("/api/v1/support/tickets", {
        method: "POST",
        body: { department: dept, subject: subject.trim(), message: message.trim() },
      });
      setDone(r.ticket_number);
      setSubject("");
      setMessage("");
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      visible={visible}
      title={t("contact_title")}
      subtitle={t("contact_sub")}
      onClose={() => {
        setDone(null);
        onClose();
      }}
      footer={
        done ? (
          <Button label={t("apps_done").replace("{app}", "").trim() || "OK"} onPress={() => { setDone(null); onClose(); }} />
        ) : (
          <Button label={t("contact_send")} onPress={send} busy={busy} disabled={subject.trim().length < 3 || message.trim().length < 10} />
        )
      }
    >
      {done ? (
        <Group>
          <View style={{ paddingVertical: 18, alignItems: "center", gap: 8 }}>
            <Feather name="check-circle" size={28} color="#6ee7b7" />
            <Text style={{ fontFamily: fontSemibold, color: colors.textPrimary, fontSize: 16 }}>{t("contact_sent")}</Text>
            <Note text={t("contact_ticket").replace("{n}", done)} />
          </View>
        </Group>
      ) : (
        <>
          <Text style={[styles.label, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{t("contact_topic")}</Text>
          <View style={styles.chips}>
            {DEPARTMENTS.map((d) => {
              const on = dept === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setDept(d)}
                  style={[styles.chip, { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: on ? colors.textPrimary : "transparent" }]}
                >
                  <Text style={{ fontFamily: fontSemibold, fontSize: 13, color: on ? colors.bg : colors.textSecondary }}>{t(`contact_dept_${d}` as any)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Field label={t("contact_subject")} value={subject} onChangeText={setSubject} maxLength={200} />
          <Field label={t("contact_message")} value={message} onChangeText={setMessage} multiline maxLength={5000} style={{ minHeight: 140, textAlignVertical: "top" }} />
          {!!error && <Note text={error} tone="error" />}
        </>
      )}
    </Sheet>
  );
}

/* ── Privacy policy / Terms, shown inside the app ─────────────────── */

export function LegalSheet({ visible, page, onClose }: { visible: boolean; page: "privacy" | "terms"; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontBold = useAppFont("bold");
  const lang = ["ar", "en", "fr", "de", "es", "it", "pt", "tr", "sq"].includes(language) ? language : "en";
  const uri = `https://www.openqcore.com/${lang}/company/legal/${page}`;
  const [loading, setLoading] = useState(true);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.legalHead, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 16, borderBottomColor: colors.border }]}>
          <Text style={[styles.legalTitle, { fontFamily: fontBold, color: colors.textPrimary }]}>
            {page === "privacy" ? t("privacy_policy") : t("legal_terms")}
          </Text>
          <Pressable onPress={onClose} hitSlop={12} style={[styles.close, { backgroundColor: colors.surfaceFloating }]}>
            <Feather name="x" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
        <WebView
          source={{ uri }}
          onLoadEnd={() => setLoading(false)}
          style={{ flex: 1, backgroundColor: colors.bg }}
          // links inside stay inside the app's viewer
          setSupportMultipleWindows={false}
        />
        {loading && <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.textSecondary} />}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, paddingHorizontal: 12, marginBottom: 14 },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: Platform.OS === "ios" ? 12 : 9 },
  item: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, marginBottom: 8, overflow: "hidden" },
  itemHead: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },
  itemQ: { flex: 1, fontSize: 14.5, lineHeight: 20 },
  itemA: { fontSize: 13.5, lineHeight: 20, paddingHorizontal: 14, paddingBottom: 14 },
  entry: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 16, marginBottom: 12 },
  entryHead: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  entryDate: { fontSize: 12 },
  tag: { fontSize: 10.5, letterSpacing: 0.5, textTransform: "uppercase" },
  entryTitle: { fontSize: 16, lineHeight: 22, marginTop: 6 },
  entrySummary: { fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  note: { flexDirection: "row", gap: 8, marginTop: 7, alignItems: "flex-start" },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 8 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 19 },
  label: { fontSize: 12.5, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  legalHead: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  legalTitle: { flex: 1, fontSize: 18 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
});
