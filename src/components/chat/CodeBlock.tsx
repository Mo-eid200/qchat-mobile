import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";

// 🔧 نفس فكرة الموقع بالظبط -- كود أطول من كده بيتحوّل لبطاقة مختصرة
// (Artifact) بدل ما يترمي كامل جوه المحادثة.
const ARTIFACT_THRESHOLD = 1500;
const COLLAPSE_LINE_COUNT = 30;
const COLLAPSED_PREVIEW_LINES = 20;

const EXT_MAP: Record<string, string> = {
  javascript: "js", typescript: "ts", tsx: "tsx", jsx: "jsx",
  python: "py", java: "java", c: "c", cpp: "cpp",
  csharp: "cs", go: "go", rust: "rs", ruby: "rb",
  php: "php", swift: "swift", kotlin: "kt", html: "html",
  css: "css", json: "json", yaml: "yml", sql: "sql",
  bash: "sh", shell: "sh", plaintext: "txt",
};

export default function CodeBlock({
  code,
  language,
  onOpenArtifact,
}: {
  code: string;
  language: string;
  onOpenArtifact?: (code: string, language: string) => void;
}) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const trimmedCode = code.replace(/\n$/, "");
  const lines = useMemo(() => trimmedCode.split("\n"), [trimmedCode]);
  const lang = language || "plaintext";

  const isArtifact = trimmedCode.length > ARTIFACT_THRESHOLD;
  const shouldOfferCollapse = lines.length > COLLAPSE_LINE_COUNT;
  const displayCode = collapsed ? lines.slice(0, COLLAPSED_PREVIEW_LINES).join("\n") : trimmedCode;

  async function handleCopy() {
    await Clipboard.setStringAsync(trimmedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (isArtifact) {
    return (
      <Pressable
        onPress={() => onOpenArtifact?.(trimmedCode, lang)}
        style={[styles.artifactCard, { borderColor: `${colors.accentBlue}40`, backgroundColor: `${colors.accentBlue}0D` }]}
      >
        <View style={[styles.artifactIcon, { backgroundColor: `${colors.accentBlue}26` }]}>
          <Feather name="file-text" size={18} color={colors.accentBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.artifactTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            code.{EXT_MAP[lang] || "txt"}
          </Text>
          <Text style={[styles.artifactMeta, { color: colors.textMuted }]}>
            {lang} · {lines.length} lines
          </Text>
        </View>
        <Feather name="chevron-right" size={16} color={colors.textMuted} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.wrap, { borderColor: colors.border, backgroundColor: `${colors.textPrimary}08` }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.langLabel, { color: colors.accentBlue }]}>{lang}</Text>

        <View style={styles.headerActions}>
          {shouldOfferCollapse && (
            <Pressable onPress={() => setCollapsed((v) => !v)} style={[styles.chip, { backgroundColor: `${colors.accentBlue}1F` }]}>
              <Text style={[styles.chipText, { color: colors.accentBlue }]}>
                {collapsed ? "Expand" : "Collapse"}
              </Text>
            </Pressable>
          )}
          <Pressable onPress={handleCopy} style={[styles.chip, { backgroundColor: `${colors.accentBlue}1F` }]}>
            <Feather name={copied ? "check" : "copy"} size={11} color={colors.accentBlue} />
            <Text style={[styles.chipText, { color: colors.accentBlue }]}>{copied ? "Copied" : "Copy"}</Text>
          </Pressable>
        </View>
      </View>

      {/* 🔧 react-native-syntax-highlighter بتحاول تعرض عناصر HTML
          (زي <code>) مش موجودة في React Native، فبتوقّع التطبيق.
          دلوقتي نص Monospace عادي من غير تلوين حسب نوع الكود -- أضمن
          وأثبت، ونقدر نرجع نضيف تلوين حقيقي بمكتبة تانية بعدين. */}
      {/* ✅ Line numbers — matches the web's ChatMessages.tsx layout:
          a fixed left column of numbers (semi-transparent blue,
          right-aligned) that stays put while the code itself scrolls
          horizontally, rather than sitting inside the same scroll
          view (which would scroll the numbers off-screen too). */}
      <View style={styles.codeRow}>
        <View style={styles.lineNumbers}>
          {displayCode.split("\n").map((_, i) => (
            <Text
              key={i}
              style={[styles.lineNumberText, { color: `${colors.accentBlue}66` }]}
            >
              {i + 1}
            </Text>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.codeScroll}>
          <Text style={[styles.codeText, { color: colors.textPrimary }]} selectable>
            {displayCode}
          </Text>
        </ScrollView>
      </View>

      {collapsed && shouldOfferCollapse && (
        <Text style={[styles.moreLines, { color: colors.accentBlue, borderTopColor: colors.border }]}>
          … {lines.length - COLLAPSED_PREVIEW_LINES} more lines
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: moderateScale(10),
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginVertical: verticalScale(6),
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(12),
    paddingVertical: verticalScale(8),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  langLabel: { fontSize: moderateScale(11), textTransform: "uppercase", fontWeight: "700", letterSpacing: 0.4 },
  headerActions: { flexDirection: "row", gap: moderateScale(6) },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(4),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(4),
    borderRadius: moderateScale(6),
  },
  chipText: { fontSize: moderateScale(10.5), fontWeight: "600" },
  // numbers on the left, same line height and top padding as the code so
  // each number sits beside its line
  codeRow: { flexDirection: "row", alignItems: "flex-start" },
  lineNumbers: {
    paddingTop: moderateScale(12),
    paddingBottom: moderateScale(12),
    paddingLeft: moderateScale(10),
    paddingRight: moderateScale(2),
    alignItems: "flex-end",
  },
  lineNumberText: {
    fontFamily: "monospace",
    fontSize: moderateScale(12.5),
    lineHeight: moderateScale(19),
  },
  codeScroll: { flex: 1, maxHeight: verticalScale(420) },
  codeText: {
    fontFamily: "monospace",
    fontSize: moderateScale(12.5),
    lineHeight: moderateScale(19),
    padding: moderateScale(12),
  },
  moreLines: {
    fontSize: moderateScale(11),
    fontWeight: "600",
    paddingHorizontal: moderateScale(12),
    paddingVertical: verticalScale(6),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  artifactCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(10),
    borderRadius: moderateScale(12),
    borderWidth: StyleSheet.hairlineWidth,
    padding: moderateScale(12),
    marginVertical: verticalScale(6),
    maxWidth: "85%",
  },
  artifactIcon: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(9),
    alignItems: "center",
    justifyContent: "center",
  },
  artifactTitle: { fontSize: moderateScale(13.5), fontWeight: "600" },
  artifactMeta: { fontSize: moderateScale(11), marginTop: 1 },
});
