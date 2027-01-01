import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  runOnJS,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from "react-native-reanimated";
import { useColors } from "../constants/colors";

const EDGE_MARGIN = 12;
const GAP_FROM_ANCHOR = 6;

export type Anchor = { x: number; y: number; width: number; height: number };

export default function PopoverMenu({
  visible,
  onClose,
  anchor,
  width = 208,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  anchor: Anchor | null;
  width?: number;
  children: React.ReactNode;
}) {
  const colors = useColors();
  const { width: screenW } = useWindowDimensions();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.92);

  // stays mounted until the fade-out ends, so closing is animated too
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      opacity.value = withTiming(1, { duration: 140, easing: Easing.out(Easing.ease) });
      scale.value = withSpring(1, { damping: 24, stiffness: 320, mass: 0.7 });
    } else {
      opacity.value = withTiming(0, { duration: 170 }, (done) => {
        if (done) runOnJS(setMounted)(false);
      });
      scale.value = withTiming(0.92, { duration: 170 });
    }
  }, [visible]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!anchor) return null;

  let left = anchor.x + anchor.width - width;
  left = Math.max(EDGE_MARGIN, Math.min(left, screenW - width - EDGE_MARGIN));
  const top = anchor.y + anchor.height + GAP_FROM_ANCHOR;

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[styles.menu, { left, top, width, backgroundColor: colors.surfaceFloating }, animStyle]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: "absolute",
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 14,
  },
});
