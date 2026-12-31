import { Feather, QuarkState, isRtlText } from "@/components/ink";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { Image } from "expo-image";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useViewer } from "../../context/ViewerContext";
import { isArabicText } from "../../lib/fonts";
import { useAppFont } from "../../lib/useAppFont";
import type { ChatStep } from "../../types/chat";

// What Quark did for a reply (searched the web, ran code, made an image…),
// folded into one line above the answer like the website; tap to see every
// step and the sources it read. Labels come from the server in the user's language.

const KIND_ICON: Record<string, keyof typeof Feather.glyphMap> = {
  search: "globe", generate: "image", document: "file-text", code: "code", data: "hash",
  memory: "cpu", files: "folder", understand: "eye", expertise: "award", think: "zap", review: "book-open",
};

function headStep(steps: ChatStep[]): ChatStep {
  return (
    steps.find((s) => s.state === "running") ||
    steps.find((s) => s.kind === "search" && s.state === "done") ||
    steps.find((s) => KIND_ICON[s.kind] && !["memory", "files", "understand", "expertise", "think", "review"].includes(s.kind)) ||
    steps[0]
  );
}

function domainOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function StepsLog({ steps }: { steps: ChatStep[] }) {
  const colors = useColors();
  const viewer = useViewer();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const [open, setOpen] = useState(false);
  if (!steps.length) return null;
  const head = headStep(steps);
  const sources = steps.flatMap((s) => s.sources ?? []);
  const uniq = sources.filter((s, i) => sources.findIndex((x) => x.url === s.url) === i);
  const rtl = isRtlText(head.label);
  const running = steps.some((s) => s.state === "running");

  const icon = (s: ChatStep, color: string) =>
    s.state === "running" ? (
      <QuarkState tool={s.tool} kind={s.kind} size={moderateScale(20)} color={colors.textPrimary} />
    ) : (
      <Feather name={s.state === "error" ? "alert-circle" : s.state === "blocked" ? "slash" : KIND_ICON[s.kind] ?? "check"} size={moderateScale(13)} color={color} />
    );

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => setOpen((v) => !v)} hitSlop={6} style={[styles.head, rtl && styles.rtl]}>
        {icon(head, colors.textMuted)}
        <Text style={[styles.headText, { fontFamily: fontRegular, color: colors.textMuted, textAlign: rtl ? "right" : "left" }]} numberOfLines={1}>
          {head.label}
          {uniq.length ? ` · ${uniq.length}` : ""}
        </Text>
        {!running && uniq.length > 0 && (
          <View style={[styles.favs, rtl && styles.rtl]}>
            {uniq.slice(0, 4).map((s) => (
              <Image key={s.url} source={{ uri: `https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(domainOf(s.url))}` }} style={[styles.fav, { borderColor: colors.surface }]} />
            ))}
          </View>
        )}
        <Feather name={open ? "chevron-up" : rtl ? "chevron-left" : "chevron-right"} size={moderateScale(14)} color={colors.textMuted} />
      </Pressable>

      {open && (
        <View style={[styles.body, { borderColor: colors.border }, rtl ? { borderRightWidth: 1, paddingRight: 12 } : { borderLeftWidth: 1, paddingLeft: 12 }]}>
          {steps.map((s) => (
            <View key={s.id} style={styles.step}>
              <View style={[styles.stepHead, rtl && styles.rtl]}>
                {icon(s, colors.textSecondary)}
                <Text style={[styles.stepText, { fontFamily: fontSemibold, color: colors.textSecondary, textAlign: rtl ? "right" : "left" }]}>
                  {s.label}
                  {s.ms && s.ms >= 100 ? `  ${(s.ms / 1000).toFixed(1)}s` : ""}
                </Text>
              </View>
              {!!s.query && <Text style={[styles.query, { fontFamily: fontRegular, color: colors.textMuted, textAlign: rtl ? "right" : "left" }]}>“{s.query}”</Text>}
              {(s.sources ?? []).slice(0, 8).map((src) => (
                <Pressable key={src.url} onPress={() => viewer.open(src.url)} style={[styles.source, rtl && styles.rtl]}>
                  <Image source={{ uri: `https://www.google.com/s2/favicons?sz=32&domain=${encodeURIComponent(domainOf(src.url))}` }} style={styles.srcFav} />
                  <Text style={[styles.srcText, { fontFamily: fontRegular, color: colors.textPrimary, textAlign: rtl ? "right" : "left" }]} numberOfLines={1}>
                    {src.title || domainOf(src.url)}
                  </Text>
                  <Text style={[styles.srcDomain, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={1}>
                    {domainOf(src.url)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: moderateScale(8) },
  rtl: { flexDirection: "row-reverse" },
  head: { flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "stretch", paddingVertical: 4 },
  headText: { flexShrink: 1, fontSize: moderateScale(13) },
  favs: { flexDirection: "row", marginHorizontal: 2 },
  fav: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, marginHorizontal: -3, backgroundColor: "#fff" },
  body: { marginTop: 6, gap: 10 },
  step: { gap: 4 },
  stepHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  stepText: { flexShrink: 1, fontSize: moderateScale(12.5) },
  query: { fontSize: moderateScale(12), fontStyle: "italic" },
  source: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 3 },
  srcFav: { width: 14, height: 14, borderRadius: 3 },
  srcText: { flex: 1, fontSize: moderateScale(12.5) },
  srcDomain: { fontSize: moderateScale(11), maxWidth: "35%" },
});
