import { Feather } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";

export type DocumentFormat = "pdf" | "docx" | "xlsx" | "pptx";

// ✅ Mirrors the web's DocumentPanel.tsx — a full-screen card for
// previewing a generated document. PDFs render natively via WebView
// (works directly, no plugin needed). docx/xlsx/pptx go through
// Google Docs Viewer (same approach most RN apps use — there's no
// native Office renderer), which needs a public URL, matching how
// the backend already serves these (R2 links, same as the web app
// consumes). Share downloads the file locally first, then hands it
// to the native share sheet — same File/Sharing pattern used
// elsewhere in this app (exportChatsDocx.ts, CodeArtifactPanel.tsx).
export default function DocumentPreviewPanel({
  visible,
  url,
  title,
  format,
  onClose,
}: {
  visible: boolean;
  url: string | null;
  title: string | null;
  format: DocumentFormat | null;
  onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const viewerUrl =
    url && format === "pdf"
      ? url
      : url
      ? `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`
      : null;

  async function handleShare() {
    if (!url) return;
    try {
      const ext = format || "pdf";
      const file = new File(Paths.cache, `document.${ext}`);
      if (file.exists) file.delete();

      const response = await fetch(url);
      const buffer = await response.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const chunkSize = 0x8000;
      let binary = "";
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      file.create();
      file.write(btoa(binary), { encoding: "base64" });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri);
      }
    } catch (error) {
      console.error("[DocumentPreviewPanel] share failed", error);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.flex, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {title || "Document"}
            </Text>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {(format || "").toUpperCase()}
            </Text>
          </View>

          <Pressable onPress={handleShare} style={[styles.iconBtn, { backgroundColor: `${colors.accentBlue}1F` }]}>
            <Feather name="share" size={16} color={colors.accentBlue} />
          </Pressable>
          <Pressable onPress={onClose} style={styles.iconBtn}>
            <Feather name="x" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        {viewerUrl && <WebView source={{ uri: viewerUrl }} style={styles.flex} startInLoadingState />}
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
});
