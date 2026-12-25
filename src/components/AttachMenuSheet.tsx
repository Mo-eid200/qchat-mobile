import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";

export default function AttachMenuSheet({
  visible,
  onClose,
  onConnectorsPress,
  onCameraPress,
  onPhotosPress,
  onFilesPress,
  onPastePress,
  onLinkChatPress,
}: {
  visible: boolean;
  onClose: () => void;
  onConnectorsPress?: () => void;
  onCameraPress?: () => void;
  onPhotosPress?: () => void;
  onFilesPress?: () => void;
  onPastePress?: () => void;
  onLinkChatPress?: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Pressable onPress={onClose} hitSlop={12}>
          <Feather name="x" size={22} color={colors.textSecondary} />
        </Pressable>
        <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("attach_title")}</Text>
        <View style={{ width: 22 }} />
      </View>

      <View style={styles.grid}>
        <AttachTile icon="camera" label={t("attach_camera")} onPress={onCameraPress} />
        <AttachTile icon="image" label={t("attach_photos")} onPress={onPhotosPress} />
        <AttachTile icon="file-text" label={t("attach_files")} onPress={onFilesPress} />
      </View>

      <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onPastePress}>
        <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
          <Feather name="clipboard" size={16} color={colors.textSecondary} />
        </View>
        <Text style={[styles.navLabel, { flex: 1, fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("attach_paste")}</Text>
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </Pressable>

      {onLinkChatPress && (
        <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onLinkChatPress}>
          <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
            <Feather name="git-merge" size={16} color={colors.textSecondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.navLabel, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("link_chat")}</Text>
            <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted, marginTop: 2 }}>{t("link_chat_title")}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textMuted} />
        </Pressable>
      )}

      <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onConnectorsPress}>
        <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
          <Feather name="link" size={16} color={colors.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.navLabel, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("attach_connectors")}</Text>
          <Text style={{ fontFamily: fontRegular, fontSize: 12, color: colors.textMuted, marginTop: 2 }}>{t("attach_connectors_hint")}</Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </Pressable>

      <Text style={[styles.autoNote, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("attach_auto_note")}</Text>
    </BottomSheet>
  );
}

function AttachTile({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  return (
    <Pressable style={[styles.tile, { backgroundColor: colors.surfaceFloating }]} onPress={onPress}>
      <View style={[styles.tileIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
        <Feather name={icon} size={20} color={colors.textSecondary} />
      </View>
      <Text style={[styles.tileLabel, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  autoNote: { fontSize: 12, lineHeight: 17, textAlign: "center", marginHorizontal: 24, marginTop: 6, marginBottom: 4 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  title: { fontSize: 16, fontWeight: "600" },
  grid: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 14,
    gap: 10,
  },
  tile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    gap: 8,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: { fontSize: 12.5, fontWeight: "500" },
  group: {
    marginHorizontal: 14,
    borderRadius: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 14,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 12,
  },
  navIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: { fontSize: 14, fontWeight: "500" },
  navValue: { fontSize: 13 },
});
