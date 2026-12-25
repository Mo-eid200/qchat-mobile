import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { isArabicText } from "../../lib/fonts";
import { tap } from "../../lib/haptics";
import { useAppFont } from "../../lib/useAppFont";
import type { ClarifyCard } from "../../types/chat";

// Questions with choices Quark asks before the work (like the website):
// tap the options (several when allowed), or write your own; Send answers in
// the chat, "You decide" lets Quark choose.
export default function ClarifyQuestions({ card, answered, onAnswer }: { card: ClarifyCard; answered?: boolean; onAnswer?: (text: string) => void }) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const questions = card.questions ?? [];
  const rtl = isArabicText(questions.map((q) => q.question).join(" "));
  const L = rtl
    ? { other: "إجابة أخرى...", send: "إرسال", skip: "قرّر أنت", answered: "تم الرد", many: "اختر أكتر من إجابة" }
    : { other: "Something else...", send: "Send", skip: "You decide", answered: "Answered", many: "Pick any that apply" };
  const [picked, setPicked] = useState<string[][]>(() => questions.map(() => []));
  const [other, setOther] = useState<string[]>(() => questions.map(() => ""));
  const [sent, setSent] = useState(false);
  const locked = !!answered || sent || !onAnswer;
  const answerOf = (i: number) => [...(picked[i] || []), ...((other[i] || "").trim() ? [other[i].trim()] : [])];
  const ready = questions.some((_, i) => answerOf(i).length > 0);

  function toggle(qi: number, option: string) {
    if (locked) return;
    tap();
    const multi = !!questions[qi]?.multi;
    setPicked((prev) => prev.map((list, i) => (i !== qi ? list : list.includes(option) ? list.filter((o) => o !== option) : multi ? [...list, option] : [option])));
    if (!multi) setOther((prev) => prev.map((v, i) => (i === qi ? "" : v)));
  }

  function send(text: string) {
    if (locked || !text.trim()) return;
    setSent(true);
    onAnswer?.(text.trim());
  }

  function submit() {
    const sep = rtl ? "، " : ", ";
    const answers = questions.map((q, i) => ({ q: q.question, a: answerOf(i) })).filter((x) => x.a.length);
    send(questions.length === 1 ? answers.map((x) => x.a.join(sep)).join("") : answers.map((x) => `${x.q} ${x.a.join(sep)}`).join("\n"));
  }

  if (!questions.length) return null;
  const align = { textAlign: rtl ? ("right" as const) : ("left" as const), writingDirection: rtl ? ("rtl" as const) : ("ltr" as const) };

  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: `${colors.textPrimary}06`, opacity: locked ? 0.6 : 1 }]}>
      {questions.map((q, qi) => (
        <View key={qi} style={styles.q}>
          <Text style={[styles.question, align, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{q.question}</Text>
          {q.multi && !locked && <Text style={[styles.hint, align, { fontFamily: fontRegular, color: colors.textMuted }]}>{L.many}</Text>}
          <View style={[styles.options, rtl && { flexDirection: "row-reverse" }]}>
            {q.options.map((o) => {
              const on = picked[qi]?.includes(o);
              return (
                <Pressable
                  key={o}
                  onPress={() => toggle(qi, o)}
                  disabled={locked}
                  style={[styles.chip, { borderColor: on ? "#B46BFFAA" : colors.border, backgroundColor: on ? "#8A00FF26" : "transparent" }]}
                >
                  {on && <Feather name="check" size={moderateScale(12)} color="#E9D5FF" />}
                  <Text style={[styles.chipText, { fontFamily: fontRegular, color: on ? "#F3E8FF" : colors.textSecondary }]}>{o}</Text>
                </Pressable>
              );
            })}
          </View>
          {!locked && (
            <TextInput
              value={other[qi]}
              onChangeText={(v) => setOther((prev) => prev.map((x, i) => (i === qi ? v : x)))}
              placeholder={L.other}
              placeholderTextColor={colors.textDisabled}
              style={[styles.other, align, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border }]}
            />
          )}
        </View>
      ))}
      <View style={[styles.actions, rtl && { flexDirection: "row-reverse" }]}>
        {locked ? (
          <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textMuted }]}>{L.answered}</Text>
        ) : (
          <>
            <Pressable onPress={submit} disabled={!ready} style={[styles.send, { backgroundColor: ready ? colors.textPrimary : `${colors.textPrimary}22` }]}>
              <Text style={[styles.sendText, { fontFamily: fontSemibold, color: ready ? colors.surface : colors.textMuted }]}>{L.send}</Text>
            </Pressable>
            <Pressable onPress={() => send(L.skip)} hitSlop={8}>
              <Text style={[styles.skip, { fontFamily: fontRegular, color: colors.textMuted }]}>{L.skip}</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 14, gap: 14, marginTop: 6, marginBottom: 6 },
  q: { gap: 8 },
  question: { fontSize: moderateScale(14.5), lineHeight: moderateScale(21) },
  hint: { fontSize: moderateScale(12) },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: moderateScale(13) },
  other: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: moderateScale(13.5) },
  actions: { flexDirection: "row", alignItems: "center", gap: 14 },
  send: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 999 },
  sendText: { fontSize: moderateScale(13.5) },
  skip: { fontSize: moderateScale(13) },
});
