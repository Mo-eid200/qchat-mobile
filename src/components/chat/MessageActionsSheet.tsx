import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import PopoverMenu, { Anchor } from "../PopoverMenu";

export default function MessageActionsSheet({
  visible,
  onClose,
  anchor,
  timestampLabel,
  onEdit,
  onCopy,
}: {
  visible: boolean;
  onClose: () => void;
  anchor: Anchor | null;
  timestampLabel: string;
  onEdit?: () => void;
  onCopy?: () => void;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");

  function handle(callback?: () => void) {
    onClose();
    callback?.();
  }

  return (
    <PopoverMenu visible={visible} onClose={onClose} anchor={anchor} width={190}>
      <View style={[styles.timestampRow, { borderBottomColor: colors.border }]}>
        <Text style={[styles.timestampText, { fontFamily: fontRegular, color: colors.textMuted }]}>
          {timestampLabel}
        </Text>
      </View>

      <Row
        icon="edit-2"
        label={t("message_edit")}
        onPress={() => handle(onEdit)}
        withDivider
      />
      <Row icon="copy" label={t("message_copy")} onPress={() => handle(onCopy)} />
    </PopoverMenu>
  );
}

function Row({
  icon,
  label,
  onPress,
  withDivider,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  withDivider?: boolean;
}) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.row,
        withDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
      android_ripple={{ color: `${colors.textPrimary}14` }}
    >
      <Text style={[styles.label, { fontFamily: fontRegular, color: colors.textPrimary }]}>{label}</Text>
      <Feather name={icon} size={15} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  timestampRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  timestampText: { fontSize: 11.5 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  label: { fontSize: 14 },
});
