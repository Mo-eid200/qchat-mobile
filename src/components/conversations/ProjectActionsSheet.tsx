import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import PopoverMenu, { Anchor } from "../PopoverMenu";

export default function ProjectActionsSheet({
  visible,
  onClose,
  anchor,
  onShare,
  onRename,
  onDelete,
}: {
  visible: boolean;
  onClose: () => void;
  anchor: Anchor | null;
  onShare?: () => void;
  onRename?: () => void;
  onDelete?: () => void;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontRegular = useAppFont("regular");

  function handle(callback?: () => void) {
    onClose();
    callback?.();
  }

  return (
    <PopoverMenu visible={visible} onClose={onClose} anchor={anchor} width={190}>
      <Row icon="share" label={t("session_menu_share")} onPress={() => handle(onShare)} withDivider />
      <Row icon="edit-2" label={t("session_menu_rename")} onPress={() => handle(onRename)} withDivider />
      <Row icon="trash-2" label={t("session_menu_delete")} destructive onPress={() => handle(onDelete)} />
    </PopoverMenu>
  );
}

function Row({
  icon,
  label,
  onPress,
  withDivider,
  destructive,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  withDivider?: boolean;
  destructive?: boolean;
}) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const color = destructive ? colors.destructive : colors.textPrimary;

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.row,
        withDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
      android_ripple={{ color: `${colors.textPrimary}14` }}
    >
      <Text style={[styles.label, { fontFamily: fontRegular, color }]}>{label}</Text>
      <Feather name={icon} size={15} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  label: { fontSize: 14 },
});
