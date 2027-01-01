import { View, Pressable, Text } from "@/components/ui/Dir";
import React, { useEffect, useState } from "react";
import { Modal, StyleSheet } from "react-native";
import Animated, {
  runOnJS,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";

// 🔧 نفس شكل InputPromptSheet بالظبط (كارت + خلفية معتّمة)، بس من
// غير حقل كتابة -- لأي تأكيد حذف/إجراء خطير في التطبيق كله.
export default function ConfirmSheet({
  visible,
  onClose,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = true,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const resolvedConfirmLabel = confirmLabel ?? t("session_menu_delete");
  const resolvedCancelLabel = cancelLabel ?? t("prompt_cancel");

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  // stays mounted until the fade-out ends, so closing is animated too
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.ease) });
      scale.value = withSpring(1, { damping: 22, stiffness: 300, mass: 0.7 });
    } else {
      opacity.value = withTiming(0, { duration: 180 }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
      scale.value = withTiming(0.9, { duration: 180 });
    }
  }, [visible]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  function handleConfirm() {
    onConfirm();
    onClose();
  }

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <View style={styles.centerWrap} pointerEvents="box-none">
          <Animated.View style={[styles.card, { backgroundColor: colors.surfaceElevated }, cardStyle]}>
            <Text style={[styles.title, { fontFamily: fontSemibold, color: colors.textPrimary }]}>{title}</Text>
            {message ? (
              <Text style={[styles.message, { fontFamily: fontRegular, color: colors.textMuted }]}>{message}</Text>
            ) : null}

            <View style={styles.actions}>
              <Pressable onPress={onClose} style={styles.actionBtn}>
                <Text style={[styles.cancelText, { fontFamily: fontRegular, color: colors.textSecondary }]}>
                  {resolvedCancelLabel}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleConfirm}
                style={[styles.actionBtn, { backgroundColor: destructive ? colors.destructive : colors.accentBlue }]}
              >
                <Text style={[styles.confirmText, { fontFamily: fontSemibold }]}>{resolvedConfirmLabel}</Text>
              </Pressable>
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.6)" },
  centerWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: moderateScale(28) },
  card: {
    width: "100%",
    maxWidth: moderateScale(320),
    borderRadius: moderateScale(18),
    padding: moderateScale(18),
  },
  title: { fontSize: moderateScale(15), marginBottom: moderateScale(8) },
  message: { fontSize: moderateScale(13), lineHeight: moderateScale(19) },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: moderateScale(8), marginTop: moderateScale(16) },
  actionBtn: { paddingHorizontal: moderateScale(14), paddingVertical: moderateScale(8), borderRadius: moderateScale(8) },
  cancelText: { fontSize: moderateScale(13.5) },
  confirmText: { color: "#fff", fontSize: moderateScale(13.5) },
});
