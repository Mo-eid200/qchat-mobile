import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";

const EXT_MAP: Record<string, string> = {
  javascript: "js", typescript: "ts", tsx: "tsx", jsx: "jsx",
  python: "py", java: "java", c: "c", cpp: "cpp",
  csharp: "cs", go: "go", rust: "rs", ruby: "rb",
  php: "php", swift: "swift", kotlin: "kt", html: "html",
  css: "css", json: "json", yaml: "yml", sql: "sql",
  bash: "sh", shell: "sh", plaintext: "txt",
};

// ✅ Mirrors the web's CodePanel.tsx — a full-screen card over the
// chat for viewing a large/artifact-tier code block, opened by
// tapping its compact card in CodeBlock.tsx (onOpenArtifact). Copy
// and Share (saves to a local file, then the native share sheet —
// same File/Sharing pattern as exportChatsDocx.ts) cover what a
// mobile user needs; a full editor isn't the goal here.
export default function CodeArtifactPanel({
  visible,
  code,
  language,
  onClose,
}: {
  visible: boolean;
  code: string | null;
  language: string | null;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);

  const lang = language || "plaintext";
  const ext = EXT_MAP[lang] || "txt";
  const lineCount = code ? code.split("\n").length : 0;

  async function handleCopy() {
    if (!code) return;
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleShare() {
    if (!code) return;
    try {
      const file = new File(Paths.cache, `code.${ext}`);
      if (file.exists) file.delete();
      file.create();
      file.write(code);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      }
    } catch (error) {
      console.error("[CodeArtifactPanel] share failed", error);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.flex, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              code.{ext}
            </Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {lang} · {lineCount} lines
            </Text>
          </View>

          <Pressable onPress={handleCopy} style={[styles.iconBtn, { backgroundColor: `${colors.accentBlue}1F` }]}>
            <Feather name={copied ? "check" : "copy"} size={16} color={colors.accentBlue} />
          </Pressable>
          <Pressable onPress={handleShare} style={[styles.iconBtn, { backgroundColor: `${colors.accentBlue}1F` }]}>
            <Feather name="share" size={16} color={colors.accentBlue} />
          </Pressable>
          <Pressable onPress={onClose} style={styles.iconBtn}>
            <Feather name="x" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView style={styles.flex}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Text style={[styles.code, { color: colors.textPrimary }]} selectable>
              {code}
            </Text>
          </ScrollView>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(8),
    paddingHorizontal: moderateScale(14),
    paddingVertical: verticalScale(10),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: moderateScale(15), fontWeight: "600" },
  meta: { fontSize: moderateScale(11), marginTop: 1 },
  iconBtn: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: moderateScale(8),
    alignItems: "center",
    justifyContent: "center",
  },
  code: {
    fontFamily: "monospace",
    fontSize: moderateScale(13),
    lineHeight: moderateScale(20),
    padding: moderateScale(14),
  },
});
