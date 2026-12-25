import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useAppFont } from "../../lib/useAppFont";
import type { ForgeRun, IrisCard } from "../../types/chat";

const MONO = "monospace";
const humanize = (k: string) => k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** A code run (Forge): language, exit status, the code (tap to show) and its output. */
export function ForgeRunCard({ run, ar }: { run: ForgeRun; ar: boolean }) {
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const [showCode, setShowCode] = useState(false);
  const ok = run.exit_code === 0 && !run.timed_out;
  const tone = ok ? "#34D399" : "#F87171";
  return (
    <View style={[styles.card, { borderColor: "#3B82F633", backgroundColor: "#0e1116" }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: "#3B82F61F", borderColor: "#3B82F640" }]}>
          <Feather name="terminal" size={moderateScale(15)} color="#93C5FD" />
        </View>
        <Text style={[styles.title, { fontFamily: fontSemibold, color: "#E5E7EB" }]}>Forge</Text>
        {!!run.language && <Text style={[styles.sub, { fontFamily: fontRegular, color: "#9CA3AF" }]}>{run.language}</Text>}
        <View style={{ flex: 1 }} />
        <View style={[styles.pill, { borderColor: `${tone}55`, backgroundColor: `${tone}1F` }]}>
          <Feather name={run.timed_out ? "clock" : ok ? "check-circle" : "x-circle"} size={11} color={tone} />
          <Text style={[styles.pillText, { color: tone, fontFamily: fontRegular }]}>
            {run.timed_out ? (ar ? "انتهى الوقت" : "Timed out") : `exit ${run.exit_code ?? "?"}`}
            {run.duration_ms ? ` · ${(run.duration_ms / 1000).toFixed(1)}s` : ""}
          </Text>
        </View>
      </View>
      {!!run.code && (
        <Pressable onPress={() => setShowCode((v) => !v)} style={styles.toggle} hitSlop={6}>
          <Feather name={showCode ? "chevron-down" : "chevron-right"} size={13} color="#9CA3AF" />
          <Text style={[styles.toggleText, { fontFamily: fontRegular, color: "#9CA3AF" }]}>{ar ? (showCode ? "إخفاء الكود" : "عرض الكود") : showCode ? "Hide code" : "Show code"}</Text>
        </Pressable>
      )}
      {showCode && !!run.code && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.pre, { backgroundColor: "#0a0c10" }]}>
          <Text selectable style={[styles.mono, { color: "#D1D5DB" }]}>{run.code}</Text>
        </ScrollView>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.pre, { backgroundColor: "#07090c" }]}>
        <Text selectable style={styles.mono}>
          {run.stdout ? <Text style={{ color: "#E5E7EB" }}>{run.stdout}</Text> : null}
          {run.stderr ? <Text style={{ color: "#FCA5A5" }}>{run.stderr}</Text> : null}
          {!run.stdout && !run.stderr ? <Text style={{ color: "#6B7280", fontStyle: "italic" }}>{ar ? "لا يوجد ناتج" : "No output"}</Text> : null}
        </Text>
      </ScrollView>
    </View>
  );
}

const RISK: Record<string, string> = { low: "#34D399", medium: "#FB923C", high: "#F87171" };
const DECISION: Record<string, { ar: string; en: string; icon: keyof typeof Feather.glyphMap; color: string }> = {
  approved: { ar: "مقبول", en: "Approved", icon: "shield", color: "#34D399" },
  review: { ar: "يحتاج مراجعة", en: "Needs review", icon: "alert-triangle", color: "#FB923C" },
  rejected: { ar: "مرفوض", en: "Rejected", icon: "x-octagon", color: "#F87171" },
};

/** A document scan / identity check (Iris): type, risk, decision and the read fields (masked). */
export function IrisResultCard({ card, ar }: { card: IrisCard; ar: boolean }) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const verify = card.kind === "verify";
  const level = String(card.risk_level || "").toLowerCase();
  const decision = card.decision ? DECISION[String(card.decision).toLowerCase()] : undefined;
  const fields = Object.entries(card.fields || {});
  const rtl = ar ? { flexDirection: "row-reverse" as const } : null;
  return (
    <View style={[styles.card, { borderColor: "#A78BFA33", backgroundColor: "#121116" }]}>
      <View style={[styles.head, rtl]}>
        <View style={[styles.badge, { backgroundColor: "#A78BFA1F", borderColor: "#A78BFA40" }]}>
          <Feather name={verify ? "shield" : "file-text"} size={moderateScale(15)} color="#C4B5FD" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { fontFamily: fontSemibold, color: "#E5E7EB", textAlign: ar ? "right" : "left" }]}>{verify ? "Iris Verify" : "Iris Scan"}</Text>
          <Text style={[styles.sub, { fontFamily: fontRegular, color: "#9CA3AF", textAlign: ar ? "right" : "left" }]} numberOfLines={1}>
            {card.document_type ? humanize(card.document_type) : ar ? "مستند" : "Document"}
            {card.pages ? ` · ${card.pages} ${ar ? "صفحة" : card.pages === 1 ? "page" : "pages"}` : ""}
          </Text>
        </View>
        {!!level && (
          <View style={[styles.pill, { borderColor: `${RISK[level] ?? "#9CA3AF"}55`, backgroundColor: `${RISK[level] ?? "#9CA3AF"}1F` }]}>
            <Text style={[styles.pillText, { color: RISK[level] ?? "#D1D5DB", fontFamily: fontRegular }]}>
              {ar ? "المخاطر" : "Risk"}: {ar ? { low: "منخفضة", medium: "متوسطة", high: "عالية" }[level] ?? level : humanize(level)}
              {typeof card.risk_score === "number" ? ` · ${card.risk_score}` : ""}
            </Text>
          </View>
        )}
      </View>
      {verify && decision && (
        <View style={[styles.toggle, rtl]}>
          <Feather name={decision.icon} size={14} color={decision.color} />
          <Text style={{ fontFamily: fontSemibold, color: decision.color, fontSize: moderateScale(13.5) }}>{ar ? decision.ar : decision.en}</Text>
          {typeof card.face_similarity === "number" && (
            <Text style={{ fontFamily: fontRegular, color: "#9CA3AF", fontSize: moderateScale(12) }}>
              · {ar ? "تطابق الوجه" : "Face match"} {Math.round(card.face_similarity * (card.face_similarity <= 1 ? 100 : 1))}%
            </Text>
          )}
        </View>
      )}
      {fields.length > 0 && (
        <View style={{ gap: 6, marginTop: 4 }}>
          {fields.map(([k, v]) => (
            <View key={k} style={[styles.field, rtl]}>
              <Text style={{ fontFamily: fontRegular, color: "#9CA3AF", fontSize: moderateScale(12) }}>{humanize(k)}</Text>
              <Text style={{ fontFamily: MONO, color: "#E5E7EB", fontSize: moderateScale(12) }} selectable>{v}</Text>
            </View>
          ))}
        </View>
      )}
      <Text style={{ fontFamily: fontRegular, color: "#6B7280", fontSize: moderateScale(11), marginTop: 6, textAlign: ar ? "right" : "left" }}>
        {ar ? "البيانات الشخصية مخفية لحمايتك" : "Personal data is masked for your privacy"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 12, marginVertical: 6, gap: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: { width: 32, height: 32, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: moderateScale(14) },
  sub: { fontSize: moderateScale(12) },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: moderateScale(11) },
  toggle: { flexDirection: "row", alignItems: "center", gap: 6 },
  toggleText: { fontSize: moderateScale(12.5) },
  pre: { borderRadius: 10, padding: 10, maxHeight: 260 },
  mono: { fontFamily: MONO, fontSize: moderateScale(12), lineHeight: moderateScale(18) },
  field: { flexDirection: "row", justifyContent: "space-between", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "#ffffff12", paddingBottom: 4 },
});
