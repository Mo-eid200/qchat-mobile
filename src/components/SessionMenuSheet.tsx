import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { Feather } from "@expo/vector-icons";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import PopoverMenu, { Anchor } from "./PopoverMenu";

type ActionKey = "share" | "rename" | "star" | "addToProject" | "delete";

export default function SessionMenuSheet({
  visible,
  onClose,
  anchor,
  isStarred = false,
  onShare,
  onRename,
  onToggleStar,
  onAddToProject,
  onDelete,
}: {
  visible: boolean;
  onClose: () => void;
  anchor: Anchor | null;
  isStarred?: boolean;
  onShare?: () => void;
  onRename?: () => void;
  onToggleStar?: () => void;
  onAddToProject?: () => void;
  onDelete?: () => void;
}) {
  const { t } = useTranslation();

  function handle(action: ActionKey, callback?: () => void) {
    onClose();
    callback?.();
  }

  return (
    <PopoverMenu visible={visible} onClose={onClose} anchor={anchor} width={200}>
      <MenuRow icon="share" label={t("session_menu_share")} onPress={() => handle("share", onShare)} withDivider />
      <MenuRow icon="edit-2" label={t("session_menu_rename")} onPress={() => handle("rename", onRename)} withDivider />
      <MenuRow
        icon="star"
        label={isStarred ? t("session_menu_unstar") : t("session_menu_star")}
        onPress={() => handle("star", onToggleStar)}
        withDivider
      />
      <MenuRow
        icon="folder-plus"
        label={t("session_menu_add_to_project")}
        onPress={() => handle("addToProject", onAddToProject)}
        withDivider
      />
      <MenuRow
        icon="trash-2"
        label={t("session_menu_delete")}
        destructive
        onPress={() => handle("delete", onDelete)}
      />
    </PopoverMenu>
  );
}

function MenuRow({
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
      <Text style={[styles.rowLabel, { fontFamily: fontRegular, color }]}>{label}</Text>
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
  rowLabel: { fontSize: 14 },
});
