import { Feather } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { enterUp } from "../../lib/motion";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { requestAccountDeletion } from "../../lib/api/account";
import { useAppFont } from "../../lib/useAppFont";

/**
 * Delete account: type the account email to confirm, plus the password
 * and the 2FA code when the account has them. The server schedules the
 * deletion and e-mails the date; the person is then signed out.
 */
export default function DeleteAccountSheet({
  visible,
  email,
  onClose,
  onDeleted,
}: {
  visible: boolean;
  email: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");

  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneDate, setDoneDate] = useState<string | null>(null);

  const matches = !!email && confirmEmail.trim().toLowerCase() === email.trim().toLowerCase();

  async function submit() {
    if (!matches || busy) return;
    setBusy(true);
    setError(null);
    try {
      const st = await requestAccountDeletion({
        confirm_email: confirmEmail.trim(),
        password: password || undefined,
        code: code.trim() || undefined,
      });
      const d = st?.scheduled_for ? new Date(st.scheduled_for) : null;
      setDoneDate(d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(language, { day: "numeric", month: "long", year: "numeric" }) : "");
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    if (doneDate !== null) {
      onDeleted();
      return;
    }
    setConfirmEmail("");
    setPassword("");
    setCode("");
    setError(null);
    onClose();
  }

  const input = [styles.input, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surfaceFloating }];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[styles.header, { paddingTop: Platform.OS === "android" ? insets.top + 8 : 14 }]}>
          <Pressable onPress={close} hitSlop={12}>
            <Feather name="x" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
          <Animated.View key={doneDate !== null ? "done" : "form"} entering={enterUp(40)}>
          {doneDate !== null ? (
            <>
              <View style={[styles.icon, { backgroundColor: "rgba(110,231,183,0.12)" }]}>
                <Feather name="check" size={22} color="#6ee7b7" />
              </View>
              <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("delete_done_title")}</Text>
              <Text style={[styles.text, { fontFamily: fontRegular, color: colors.textSecondary }]}>
                {doneDate ? t("delete_done_body_date").replace("{date}", doneDate) : t("delete_done_body")}
              </Text>
              <Pressable onPress={close} style={[styles.primary, { backgroundColor: colors.textPrimary }]}>
                <Text style={[styles.primaryText, { fontFamily: fontSemibold, color: colors.bg }]}>{t("delete_done_button")}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={[styles.icon, { backgroundColor: `${colors.destructive}1f` }]}>
                <Feather name="trash-2" size={20} color={colors.destructive} />
              </View>
              <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("delete_title")}</Text>
              <Text style={[styles.text, { fontFamily: fontRegular, color: colors.textSecondary }]}>{t("delete_body")}</Text>

              <Text style={[styles.label, { fontFamily: fontSemibold, color: colors.textSecondary }]}>
                {t("delete_type_email").replace("{email}", email)}
              </Text>
              <TextInput
                value={confirmEmail}
                onChangeText={setConfirmEmail}
                placeholder={email}
                placeholderTextColor={colors.textDisabled}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={input}
              />

              <Text style={[styles.label, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{t("delete_password")}</Text>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry style={input} placeholderTextColor={colors.textDisabled} />

              <Text style={[styles.label, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{t("delete_code")}</Text>
              <TextInput
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 8))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                style={input}
              />

              {error && <Text style={[styles.error, { fontFamily: fontRegular, color: colors.destructive }]}>{error}</Text>}

              <Pressable
                onPress={submit}
                disabled={!matches || busy}
                style={[styles.primary, { backgroundColor: colors.destructive, opacity: !matches || busy ? 0.45 : 1 }]}
              >
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={[styles.primaryText, { fontFamily: fontSemibold, color: "#fff" }]}>{t("delete_confirm")}</Text>}
              </Pressable>
            </>
          )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 18, paddingBottom: 6, alignItems: "flex-end" },
  body: { paddingHorizontal: 22 },
  icon: {
    width: moderateScale(46),
    height: moderateScale(46),
    borderRadius: moderateScale(14),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: verticalScale(14),
  },
  title: { fontSize: moderateScale(20), marginBottom: 8 },
  text: { fontSize: moderateScale(13.5), lineHeight: moderateScale(20), marginBottom: verticalScale(18) },
  label: { fontSize: moderateScale(12.5), marginBottom: 6, marginTop: 6 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 13 : 9,
    fontSize: moderateScale(14.5),
    marginBottom: 8,
  },
  error: { fontSize: moderateScale(12.5), marginTop: 6 },
  primary: { marginTop: verticalScale(18), height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  primaryText: { fontSize: moderateScale(15) },
});
