import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import Animated from "react-native-reanimated";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { enterFade, exitFade, glide } from "../../lib/motion";
import { useAppFont } from "../../lib/useAppFont";

export type ComposerNotice = {
  id: string;
  icon: keyof typeof Feather.glyphMap;
  text: string;
  tone?: "info" | "warn" | "brand";
  action?: { label: string; onPress: () => void };
  onDismiss?: () => void;
};

// Short notes that sit just above the message box (like the plans card):
// free messages running out, Q-Power low, a long chat, "Memory updated",
// a message waiting to send. Each one slides in and out on its own.
export default function ComposerNotices({ notices }: { notices: ComposerNotice[] }) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  if (!notices.length) return null;
  return (
    <View style={styles.stack}>
      {notices.map((n) => {
        const accent = n.tone === "warn" ? "#FFB020" : n.tone === "brand" ? "#B46BFF" : colors.textSecondary;
        return (
          <Animated.View
            key={n.id}
            entering={enterFade()}
            exiting={exitFade}
            layout={glide}
            style={[styles.row, { backgroundColor: colors.surfaceFloating, borderColor: `${accent}40` }]}
          >
            <Feather name={n.icon} size={moderateScale(14)} color={accent} />
            <Text style={[styles.text, { fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={2}>
              {n.text}
            </Text>
            {n.action && (
              <Pressable onPress={n.action.onPress} hitSlop={8} style={[styles.action, { backgroundColor: `${accent}22` }]}>
                <Text style={[styles.actionText, { fontFamily: fontSemibold, color: colors.textPrimary }]} numberOfLines={1}>
                  {n.action.label}
                </Text>
              </Pressable>
            )}
            {n.onDismiss && (
              <Pressable onPress={n.onDismiss} hitSlop={10} accessibilityLabel="Dismiss">
                <Feather name="x" size={moderateScale(14)} color={colors.textMuted} />
              </Pressable>
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 6, paddingHorizontal: 2, paddingBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, fontSize: moderateScale(12.5), lineHeight: moderateScale(17) },
  action: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, maxWidth: "48%" },
  actionText: { fontSize: moderateScale(12) },
});
