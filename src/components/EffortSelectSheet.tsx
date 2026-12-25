import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { useColors } from "../constants/colors";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import BottomSheet from "./BottomSheet";

export type EffortLevel = "low" | "medium" | "high";

const LEVELS: EffortLevel[] = ["low", "medium", "high"];

export default function EffortSelectSheet({
  visible,
  onClose,
  selected,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  selected: EffortLevel;
  onSelect: (level: EffortLevel) => void;
}) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const fontBold = useAppFont("bold");

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>
        {t("model_effort_label")}
      </Text>

      <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
        {LEVELS.map((level, i) => {
          const isSelected = level === selected;
          return (
            <Pressable
              key={level}
              onPress={() => {
                onSelect(level);
                onClose();
              }}
              style={[styles.row, i < LEVELS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
            >
              <Text
                style={[
                  styles.label,
                  { fontFamily: fontSemibold, color: isSelected ? colors.accentBlue : colors.textPrimary },
                ]}
              >
                {t(`model_effort_${level}` as any)}
              </Text>
              {isSelected && <Feather name="check" size={18} color={colors.accentBlue} />}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, paddingHorizontal: 18, marginBottom: 12 },
  group: { marginHorizontal: 14, borderRadius: 16, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 16 },
  label: { fontSize: 15 },
});
