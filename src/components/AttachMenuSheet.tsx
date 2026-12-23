import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";

export default function AttachMenuSheet({
  visible,
  onClose,
  researchEnabled,
  onToggleResearch,
  webSearchEnabled,
  onToggleWebSearch,
  onToolAccessPress,
  onConnectorsPress,
  onCameraPress,
  onPhotosPress,
  onFilesPress,
}: {
  visible: boolean;
  onClose: () => void;
  researchEnabled: boolean;
  onToggleResearch: (v: boolean) => void;
  webSearchEnabled: boolean;
  onToggleWebSearch: (v: boolean) => void;
  toolAccessLabel?: string;
  onToolAccessPress?: () => void;
  onConnectorsPress?: () => void;
  onCameraPress?: () => void;
  onPhotosPress?: () => void;
  onFilesPress?: () => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontBold = useAppFont("bold");

  return (
    <BottomSheet visible={visible} onClose={onClose} bottomOffset={150}>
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

      <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
        <ToggleRow
          icon="search"
          label={t("attach_research")}
          value={researchEnabled}
          onChange={onToggleResearch}
          withDivider
        />
        <ToggleRow
          icon="globe"
          label={t("attach_web_search")}
          value={webSearchEnabled}
          onChange={onToggleWebSearch}
        />
      </View>

      <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onToolAccessPress}>
        <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
          <Feather name="briefcase" size={16} color={colors.textSecondary} />
        </View>
        <Text style={[styles.navLabel, { flex: 1, color: colors.textPrimary }]}>{t("attach_tool_access")}</Text>
        <Text style={[styles.navValue, { color: colors.textMuted }]}>{t("attach_tool_access_auto")}</Text>
        <Feather name="chevron-right" size={18} color={colors.textMuted} style={{ marginLeft: 6 }} />
      </Pressable>

      <Pressable style={[styles.navRow, { backgroundColor: colors.surfaceFloating }]} onPress={onConnectorsPress}>
        <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
          <Feather name="link" size={16} color={colors.textSecondary} />
        </View>
        <Text style={[styles.navLabel, { flex: 1, fontFamily: fontSemibold, color: colors.textPrimary }]}>
          {t("attach_connectors")}
        </Text>
        <Feather name="chevron-right" size={18} color={colors.textMuted} />
      </Pressable>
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

function ToggleRow({
  icon,
  label,
  value,
  onChange,
  withDivider,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  withDivider?: boolean;
}) {
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  return (
    <View
      style={[
        styles.toggleRow,
        withDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
    >
      <View style={[styles.navIcon, { backgroundColor: `${colors.textPrimary}1A` }]}>
        <Feather name={icon} size={16} color={colors.textSecondary} />
      </View>
      <Text style={[styles.navLabel, { flex: 1, fontFamily: fontSemibold, color: colors.textPrimary }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: `${colors.textPrimary}33`, true: colors.accentBlue }}
        thumbColor={colors.textPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
