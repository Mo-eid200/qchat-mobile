import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Modal, Platform, StyleSheet } from "react-native";
import { TextInput } from "./ui/AppText";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import { getSettings, saveSettings } from "../lib/api/settings";
import { MIN_AGE, readBirthday } from "../lib/birthday";
import { enterFade, enterUp } from "../lib/motion";
import { useAppFont } from "../lib/useAppFont";
import { Button, Note } from "./ui/Sheet";

/**
 * Every account needs a date of birth (13 or older), including ones made
 * with Google or Microsoft, which don't ask for it. When the account has
 * none saved, this full-screen step appears after sign-in and can't be
 * skipped; the only other way out is signing out.
 */
export default function BirthdayGate({ onSignOut }: { onSignOut: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const settings = useQuery({ queryKey: ["me-settings"], queryFn: getSettings, retry: 2 });

  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);

  // Only gate once the settings are actually loaded; a network error never locks people out.
  const missing = settings.isSuccess && !settings.data?.personalization?.birthday;

  async function save() {
    const { iso, age } = readBirthday(day, month, year);
    if (!iso) return setError(t("error_birthday_invalid"));
    if (age < MIN_AGE) return setError(t("error_birthday_too_young"));
    setBusy(true);
    setError(null);
    try {
      const next = await saveSettings({ personalization: { birthday: iso } });
      Keyboard.dismiss();
      qc.setQueryData(["me-settings"], next?.personalization ? next : { ...settings.data, personalization: { ...settings.data?.personalization, birthday: iso } });
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  const box = [styles.input, { fontFamily: fontSemibold, color: colors.textPrimary, backgroundColor: colors.surfaceFloating, borderColor: colors.border }];

  return (
    <Modal visible={missing} animationType="fade" onRequestClose={() => {}} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[styles.wrap, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}>
          <Animated.View entering={enterFade()} style={[styles.icon, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
            <Feather name="gift" size={26} color={colors.textPrimary} />
          </Animated.View>
          <Animated.View entering={enterUp(60)}>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("bday_gate_title")}</Text>
            <Text style={[styles.sub, { fontFamily: fontRegular, color: colors.textSecondary }]}>{t("bday_gate_sub")}</Text>
          </Animated.View>

          <Animated.View entering={enterUp(180)} style={styles.row}>
            <TextInput
              value={day}
              onChangeText={(v) => {
                const s = v.replace(/\D/g, "").slice(0, 2);
                setDay(s);
                if (s.length === 2) monthRef.current?.focus();
              }}
              placeholder={t("birthday_day")}
              placeholderTextColor={colors.textDisabled}
              keyboardType="number-pad"
              style={[box, { flex: 1, width: 0, minWidth: 0 }]}
              accessibilityLabel={`${t("birthday_label")} ${t("birthday_day")}`}
            />
            <TextInput
              ref={monthRef}
              value={month}
              onChangeText={(v) => {
                const s = v.replace(/\D/g, "").slice(0, 2);
                setMonth(s);
                if (s.length === 2) yearRef.current?.focus();
              }}
              placeholder={t("birthday_month")}
              placeholderTextColor={colors.textDisabled}
              keyboardType="number-pad"
              style={[box, { flex: 1, width: 0, minWidth: 0 }]}
              accessibilityLabel={`${t("birthday_label")} ${t("birthday_month")}`}
            />
            <TextInput
              ref={yearRef}
              value={year}
              onChangeText={(v) => setYear(v.replace(/\D/g, "").slice(0, 4))}
              placeholder={t("birthday_year")}
              placeholderTextColor={colors.textDisabled}
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={save}
              style={[box, { flex: 1.5, width: 0, minWidth: 0 }]}
              accessibilityLabel={`${t("birthday_label")} ${t("birthday_year")}`}
            />
          </Animated.View>

          {!!error && <Note text={error} tone="error" />}

          <View style={{ flex: 1 }} />
          <Animated.View entering={enterUp(240)} style={{ gap: 10 }}>
            <Note text={t("bday_gate_private")} />
            <Button label={t("bday_gate_continue")} onPress={save} busy={busy} disabled={!day || !month || year.length !== 4} />
            <Pressable onPress={onSignOut} style={{ alignItems: "center", paddingVertical: 10 }}>
              <Text style={{ fontFamily: fontSemibold, color: colors.textMuted, fontSize: 14 }}>{t("settings_sign_out")}</Text>
            </Pressable>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 24, width: "100%", maxWidth: 480, alignSelf: "center" },
  icon: { width: 56, height: 56, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  title: { fontSize: 26, lineHeight: 32 },
  sub: { fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 26 },
  row: { flexDirection: "row", gap: 10, marginBottom: 12 },
  // fixed height + no font padding keeps the text and the cursor in the middle on Android
  input: {
    height: 56,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingVertical: 0,
    paddingHorizontal: 8,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    fontSize: 18,
  },
});
