import { useEffect, useState } from "react";
import { Modal, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";

// =====================================================================
// A page that slides in from the side over what's behind it, and slides
// back out when it closes (the exit is animated too, it doesn't just
// vanish). Swipe from the left edge to go back, like iOS.
// =====================================================================

export const OPEN = { duration: 360, easing: Easing.bezier(0.22, 1, 0.36, 1) };
export const CLOSE = { duration: 280, easing: Easing.bezier(0.4, 0, 0.2, 1) };

/** Keeps something mounted while it animates out. progress runs 0 → 1 on open, back to 0 on close. */
export function usePresence(visible: boolean, open = OPEN, close = CLOSE): { mounted: boolean; progress: SharedValue<number> } {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, open);
    } else {
      progress.value = withTiming(0, close, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  return { mounted, progress };
}

export default function SlideModal({
  visible,
  onRequestClose,
  children,
}: {
  visible: boolean;
  onRequestClose: () => void;
  children: React.ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { mounted, progress } = usePresence(visible);

  // swipe from the left edge to go back
  const pan = Gesture.Pan()
    .hitSlop({ left: 0, width: 28 })
    .activeOffsetX(12)
    .failOffsetY([-14, 14])
    .onUpdate((e) => {
      progress.value = Math.min(1, Math.max(0, 1 - e.translationX / width));
    })
    .onEnd((e) => {
      if (e.translationX > width * 0.3 || e.velocityX > 800) runOnJS(onRequestClose)();
      else progress.value = withTiming(1, OPEN);
    });

  const panel = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [width, 0]) }],
  }));
  const backdrop = useAnimatedStyle(() => ({ opacity: progress.value * 0.5 }));

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
        <GestureDetector gesture={pan}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.panel,
              { backgroundColor: colors.bg, paddingTop: Platform.OS === "ios" ? insets.top : 0 },
              panel,
            ]}
          >
            <View style={{ flex: 1 }}>{children}</View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "#000" },
  panel: {
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: -6, height: 0 },
    elevation: 24,
  },
});
