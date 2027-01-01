import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator } from "@/components/ink";
import { useState } from "react";
import { StyleSheet } from "react-native";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { reportReply, type ReportReason } from "../../lib/api/reports";
import { useAppFont } from "../../lib/useAppFont";
import BottomSheet from "../BottomSheet";
import { TextInput } from "../ui/AppText";

const REASONS: ReportReason[] = ["offensive", "harmful", "sexual", "hateful", "false", "privacy", "other"];

/** Report an AI reply: pick a reason, add a note if you like, send for review. */
export default function ReportSheet({
  visible,
  onClose,
  excerpt,
  messageId,
  sessionId,
}: {
  visible: boolean;
  onClose: () => void;
  excerpt: string;
  messageId?: string;
  sessionId?: string | null;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  function close() {
    onClose();
    setTimeout(() => {
      setReason(null);
      setNote("");
      setState("idle");
    }, 300);
  }

  async function send() {
    if (!reason) return;
    setState("sending");
    const ok = await reportReply({ reason, note: note.trim(), sessionId, messageId, excerpt });
    setState(ok ? "sent" : "failed");
    if (ok) setTimeout(close, 1400);
  }

  return (
    <BottomSheet visible={visible} onClose={close}>
      <View style={styles.body}>
        {state === "sent" ? (
          <View style={styles.done}>
            <Feather name="check-circle" size={moderateScale(26)} color="#34D399" />
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("report_thanks")}</Text>
          </View>
        ) : (
          <>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("report_title")}</Text>
            <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("report_hint")}</Text>
            <View style={styles.reasons}>
              {REASONS.map((r) => {
                const on = reason === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setReason(r)}
                    style={[styles.chip, { borderColor: on ? "#F87171AA" : colors.border, backgroundColor: on ? "#F8717122" : "transparent" }]}
                  >
                    <Text style={[styles.chipText, { fontFamily: fontRegular, color: on ? colors.textPrimary : colors.textSecondary }]}>{t(`report_reason_${r}` as any)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t("report_note")}
              placeholderTextColor={colors.textDisabled}
              multiline
              maxLength={1000}
              style={[styles.note, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border }]}
            />
            {state === "failed" && <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.destructive }]}>{t("error_generic")}</Text>}
            <Pressable
              onPress={send}
              disabled={!reason || state === "sending"}
              style={[styles.send, { backgroundColor: reason ? "#EF4444" : `${colors.textPrimary}22` }]}
            >
              {state === "sending" ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={[styles.sendText, { fontFamily: fontSemibold, color: reason ? "#fff" : colors.textMuted }]}>{t("report_send")}</Text>
              )}
            </Pressable>
          </>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 18, gap: 12 },
  title: { fontSize: moderateScale(17) },
  hint: { fontSize: moderateScale(12.5) },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: moderateScale(13) },
  note: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, minHeight: 70, textAlignVertical: "top", fontSize: moderateScale(13.5) },
  send: { alignItems: "center", justifyContent: "center", borderRadius: 999, paddingVertical: 12 },
  sendText: { fontSize: moderateScale(14) },
  done: { alignItems: "center", gap: 10, paddingVertical: 18 },
});
