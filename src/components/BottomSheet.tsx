import React, { useEffect } from "react";
import { Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../constants/colors";

// =====================================================================
// A sheet that rises from the bottom (or drops from the top) and goes
// back the same way when it closes: it stays on screen until the exit
// finishes. It clears the phone's navigation bar and rides up with the
// keyboard, so a text field inside it is never hidden.
// =====================================================================

const OPEN_SPRING = { damping: 30, stiffness: 260, mass: 0.9, overshootClamping: true };
const CLOSE = { duration: 240, easing: Easing.bezier(0.4, 0, 0.2, 1) };

export default function BottomSheet({
  visible,
  onClose,
  children,
  maxHeight,
  edge = "bottom",
  bottomOffset = 0,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxHeight?: number;
  edge?: "bottom" | "top";
  bottomOffset?: number;
}) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { height: screenH, width } = useWindowDimensions();
  const isTop = edge === "top";
  // keyboard: some phones shrink the window for it, some don't. Measure how
  // much the window really shrank and lift the sheet by whatever is left.
  const [kb, setKb] = React.useState(0);
  const [layoutH, setLayoutH] = React.useState(0);
  const fullH = React.useRef(0);
  const lift = useSharedValue(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", (e) =>
      setKb(e.endCoordinates.height)
    );
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setKb(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    if (isTop) return;
    const resized = Math.max(0, fullH.current - layoutH);
    const need = kb > 0 ? Math.max(0, kb - resized - insets.bottom - bottomOffset) : 0;
    lift.value = withTiming(need, { duration: 220, easing: Easing.out(Easing.cubic) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kb, layoutH]);

  const [mounted, setMounted] = React.useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withSpring(1, OPEN_SPRING);
    } else {
      progress.value = withTiming(0, CLOSE, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // a sheet that stands on something (the message bar) never reaches the status bar
  const resolvedMaxHeight = Math.min(maxHeight ?? screenH * 0.85, screenH - bottomOffset - insets.top - 12);

  const sheetStyle = useAnimatedStyle(() => {
    const travel = isTop ? -screenH * 0.6 : screenH * 0.6;
    return {
      transform: [{ translateY: interpolate(progress.value, [0, 1], [travel, 0]) - lift.value }],
      opacity: interpolate(progress.value, [0, 0.25, 1], [0, 1, 1]),
    };
  });
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView
        style={StyleSheet.absoluteFill}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > fullH.current) fullH.current = h;
          setLayoutH(h);
        }}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceElevated,
              maxHeight: resolvedMaxHeight,
              // on tablets the sheet stays a comfortable width, centred
              width: Math.min(width, 640),
              left: (width - Math.min(width, 640)) / 2,
            },
            isTop
              ? [styles.sheetTop, { paddingTop: insets.top + 10 }]
              : [styles.sheetBottom, { bottom: bottomOffset, paddingBottom: insets.bottom + 16 }],
            sheetStyle,
          ]}
        >
          {!isTop && <View style={styles.handle} />}
          <ScrollView showsVerticalScrollIndicator={false} bounces={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {isTop && <View style={[styles.handle, styles.handleBottom]} />}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: {
    position: "absolute",
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 20, shadowOffset: { width: 0, height: -4 } },
      default: { elevation: 24 },
    }),
  },
  sheetBottom: { bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10 },
  sheetTop: { top: 0, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 12 },
  handle: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)", marginBottom: 14 },
  handleBottom: { marginBottom: 0, marginTop: 4 },
});
