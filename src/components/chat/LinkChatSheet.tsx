import { Feather } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import type { SessionItem } from "../../types/sidebar";
import BottomSheet from "../BottomSheet";

export const MAX_LINKED = 3;

/** Pick up to three earlier chats for Quark to remember in this one. */
export default function LinkChatSheet({
  visible,
  onClose,
  sessions,
  selected,
  onChange,
}: {
  visible: boolean;
  onClose: () => void;
  sessions: SessionItem[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");

  function toggle(id: string) {
    if (selected.includes(id)) onChange(selected.filter((x) => x !== id));
    else if (selected.length < MAX_LINKED) onChange([...selected, id]);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight={height * 0.7}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{t("link_chat_title")}</Text>
          <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("link_chat_hint")}</Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10} style={[styles.done, { backgroundColor: colors.surfaceFloating }]}>
          <Text style={[styles.doneText, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{t("link_chat_done")}</Text>
        </Pressable>
      </View>
      <ScrollView style={{ maxHeight: height * 0.5 }} contentContainerStyle={{ paddingBottom: 16 }}>
        {sessions.length === 0 ? (
          <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>{t("link_chat_empty")}</Text>
        ) : (
          sessions.map((s) => {
            const on = selected.includes(s.id);
            const full = !on && selected.length >= MAX_LINKED;
            return (
              <Pressable
                key={s.id}
                onPress={() => toggle(s.id)}
                disabled={full}
                style={[styles.row, { opacity: full ? 0.4 : 1, backgroundColor: on ? `${colors.textPrimary}10` : "transparent" }]}
              >
                <Feather name="message-square" size={moderateScale(15)} color={colors.textMuted} />
                <Text style={[styles.rowText, { fontFamily: fontRegular, color: colors.textPrimary }]} numberOfLines={1}>
                  {s.title || "Untitled"}
                </Text>
                <View style={[styles.check, { borderColor: on ? "#8A00FF" : colors.border, backgroundColor: on ? "#8A00FF" : "transparent" }]}>
                  {on && <Feather name="check" size={moderateScale(12)} color="#fff" />}
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10 },
  title: { fontSize: moderateScale(17) },
  hint: { fontSize: moderateScale(12.5), marginTop: 3 },
  done: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  doneText: { fontSize: moderateScale(13) },
  empty: { textAlign: "center", padding: 24, fontSize: moderateScale(13) },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingVertical: 12 },
  rowText: { flex: 1, fontSize: moderateScale(14) },
  check: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
