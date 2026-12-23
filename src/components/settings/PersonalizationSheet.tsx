import { Feather } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { enterUp } from "../../lib/motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import type { TranslationKey } from "../../i18n";
import { getSettings, saveSettings, type ReplyStyle, type UserSettings } from "../../lib/api/settings";
import { useAppFont } from "../../lib/useAppFont";

export const SETTINGS_KEY = ["me-settings"] as const;

const STYLES: ReplyStyle[] = ["default", "concise", "detailed", "friendly", "professional", "teacher"];
const LANGS: { code: string; label: string }[] = [
  { code: "auto", label: "" },
  { code: "ar", label: "العربية" },
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "tr", label: "Türkçe" },
  { code: "sq", label: "Shqip" },
];

/** Personalization, the same settings as the website: what Quark calls you,
 *  your birthday, work and context, how it should reply, and in what language. */
export default function PersonalizationSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const qc = useQueryClient();
  const settings = useQuery({ queryKey: SETTINGS_KEY, queryFn: getSettings, enabled: visible, staleTime: 60_000 });

  const [enabled, setEnabled] = useState(true);
  const [callMe, setCallMe] = useState("");
  const [work, setWork] = useState("");
  const [about, setAbout] = useState("");
  const [instructions, setInstructions] = useState("");
  const [style, setStyle] = useState<ReplyStyle>("default");
  const [replyLang, setReplyLang] = useState("auto");
  const [bd, setBd] = useState({ d: "", m: "", y: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  useEffect(() => {
    const s = settings.data;
    if (!s || !visible) return;
    const p = s.personalization;
    setEnabled(p.enabled !== false);
    setCallMe(p.call_me || "");
    setWork(p.work || "");
    setAbout(p.about || "");
    setInstructions(p.instructions || "");
    setStyle(p.style || "default");
    setReplyLang(s.chat?.reply_language || "auto");
    const [y, m, d] = (p.birthday || "").split("-");
    setBd({ d: d || "", m: m || "", y: y || "" });
    setSaved(false);
    setError(null);
  }, [settings.data, visible]);

  function birthdayValue(): string | null {
    if (!bd.d && !bd.m && !bd.y) return "";
    const day = Number(bd.d), month = Number(bd.m), year = Number(bd.y);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (bd.y.length !== 4 || dt.getUTCDate() !== day || dt.getUTCMonth() !== month - 1) return null;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  async function save() {
    const birthday = birthdayValue();
    if (birthday === null) {
      setError(t("error_birthday_invalid"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const next: UserSettings = await saveSettings({
        personalization: { enabled, call_me: callMe.trim(), work: work.trim(), about: about.trim(), instructions: instructions.trim(), style, birthday },
        chat: { reply_language: replyLang },
      });
      qc.setQueryData(SETTINGS_KEY, next);
      setSaved(true);
      setTimeout(onClose, 600);
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setSaving(false);
    }
  }

  const input = [styles.input, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surfaceFloating }];
  const label = [styles.label, { fontFamily: fontSemibold, color: colors.textSecondary }];
  const inner = [styles.inner, width >= 700 && { maxWidth: 640 }];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[inner, styles.headerRow, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 18 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("pers_title")}</Text>
            <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("pers_sub")}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={12} style={[styles.close, { backgroundColor: colors.surfaceFloating }]}>
            <Feather name="x" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        {settings.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.textSecondary} />
        ) : (
          <ScrollView contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            <Animated.View entering={enterUp(60)} style={inner}>
              <View style={[styles.switchRow, { backgroundColor: colors.surfaceFloating }]}>
                <Text style={[styles.switchLabel, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("pers_enabled")}</Text>
                <Switch value={enabled} onValueChange={setEnabled} />
              </View>

              <Text style={label}>{t("pers_call_me")}</Text>
              <TextInput value={callMe} onChangeText={setCallMe} placeholder={t("pers_call_me_ph")} placeholderTextColor={colors.textDisabled} style={input} maxLength={60} />

              <Text style={label}>{t("birthday_label")}</Text>
              <View style={styles.bdRow}>
                <TextInput
                  value={bd.d}
                  onChangeText={(v) => {
                    const n = v.replace(/\D/g, "").slice(0, 2);
                    setBd((b) => ({ ...b, d: n }));
                    if (n.length === 2) monthRef.current?.focus();
                  }}
                  placeholder={t("birthday_day")}
                  placeholderTextColor={colors.textDisabled}
                  keyboardType="number-pad"
                  style={[input, styles.bdPart]}
                />
                <TextInput
                  ref={monthRef}
                  value={bd.m}
                  onChangeText={(v) => {
                    const n = v.replace(/\D/g, "").slice(0, 2);
                    setBd((b) => ({ ...b, m: n }));
                    if (n.length === 2) yearRef.current?.focus();
                  }}
                  placeholder={t("birthday_month")}
                  placeholderTextColor={colors.textDisabled}
                  keyboardType="number-pad"
                  style={[input, styles.bdPart]}
                />
                <TextInput
                  ref={yearRef}
                  value={bd.y}
                  onChangeText={(v) => setBd((b) => ({ ...b, y: v.replace(/\D/g, "").slice(0, 4) }))}
                  placeholder={t("birthday_year")}
                  placeholderTextColor={colors.textDisabled}
                  keyboardType="number-pad"
                  style={[input, styles.bdYear]}
                />
              </View>

              <Text style={label}>{t("pers_work")}</Text>
              <TextInput value={work} onChangeText={setWork} placeholder={t("pers_work_ph")} placeholderTextColor={colors.textDisabled} style={input} maxLength={160} />

              <Text style={label}>{t("pers_about")}</Text>
              <TextInput
                value={about}
                onChangeText={setAbout}
                placeholder={t("pers_about_ph")}
                placeholderTextColor={colors.textDisabled}
                style={[input, styles.multi]}
                multiline
                maxLength={1000}
              />

              <Text style={label}>{t("pers_instructions")}</Text>
              <TextInput
                value={instructions}
                onChangeText={setInstructions}
                placeholder={t("pers_instructions_ph")}
                placeholderTextColor={colors.textDisabled}
                style={[input, styles.multi]}
                multiline
                maxLength={1500}
              />

              <Text style={label}>{t("pers_style")}</Text>
              <View style={styles.chips}>
                {STYLES.map((s) => {
                  const on = style === s;
                  return (
                    <Pressable
                      key={s}
                      onPress={() => setStyle(s)}
                      style={[styles.chip, { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: on ? colors.textPrimary : "transparent" }]}
                    >
                      <Text style={[styles.chipText, { fontFamily: fontSemibold, color: on ? colors.bg : colors.textSecondary }]}>
                        {t(`style_${s}` as TranslationKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={label}>{t("pers_reply_language")}</Text>
              <View style={styles.chips}>
                {LANGS.map((l) => {
                  const on = replyLang === l.code;
                  return (
                    <Pressable
                      key={l.code}
                      onPress={() => setReplyLang(l.code)}
                      style={[styles.chip, { borderColor: on ? colors.textPrimary : colors.border, backgroundColor: on ? colors.textPrimary : "transparent" }]}
                    >
                      <Text style={[styles.chipText, { fontFamily: fontSemibold, color: on ? colors.bg : colors.textSecondary }]}>
                        {l.code === "auto" ? t("lang_auto") : l.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          </ScrollView>
        )}

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12, borderTopColor: colors.border }]}>
          <View style={inner}>
            {error && <Text style={[styles.error, { fontFamily: fontRegular, color: colors.destructive }]}>{error}</Text>}
            <Pressable onPress={save} disabled={saving} style={({ pressed }) => [styles.cta, { opacity: saving ? 0.6 : pressed ? 0.88 : 1 }]}>
              {saving ? (
                <ActivityIndicator color="#0b0f19" />
              ) : (
                <Text style={[styles.ctaText, { fontFamily: fontSemibold }]}>{saved ? t("pers_saved") : t("pers_save")}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inner: { width: "100%", paddingHorizontal: 20, alignSelf: "center" },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingBottom: 14 },
  title: { fontSize: 24, lineHeight: 30 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, marginBottom: 6 },
  switchLabel: { flex: 1, fontSize: 14.5 },
  label: { fontSize: 12.5, marginTop: 14, marginBottom: 6 },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 12 : 9, fontSize: 15 },
  multi: { minHeight: 84, textAlignVertical: "top" },
  bdRow: { flexDirection: "row", gap: 8 },
  bdPart: { flexGrow: 2, flexBasis: 0, minWidth: 0, textAlign: "center" },
  bdYear: { flexGrow: 3, flexBasis: 0, minWidth: 0, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  chipText: { fontSize: 13 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  error: { fontSize: 12.5, marginBottom: 8, textAlign: "center" },
  cta: { height: 50, borderRadius: 14, backgroundColor: "#ffffff", alignItems: "center", justifyContent: "center" },
  ctaText: { color: "#0b0f19", fontSize: 15 },
});
