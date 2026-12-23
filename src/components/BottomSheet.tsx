import React, { useEffect } from "react";
import { Dimensions, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../constants/colors";

const { height: SCREEN_H } = Dimensions.get("window");
const DEFAULT_MAX_HEIGHT = SCREEN_H * 0.85;

const OPEN_SPRING = { damping: 28, stiffness: 160, mass: 0.9 };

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
  const isTop = edge === "top";
  const closedValue = isTop ? -SCREEN_H : SCREEN_H;

  const resolvedMaxHeight = maxHeight ?? DEFAULT_MAX_HEIGHT;

  const translateY = useSharedValue(closedValue);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 220 });
      translateY.value = withSpring(0, OPEN_SPRING);
    } else {
      backdropOpacity.value = withTiming(0, { duration: 180 });
      translateY.value = withSpring(closedValue, OPEN_SPRING);
    }
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            backdropStyle,
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceElevated,
              maxHeight: resolvedMaxHeight,
            },
            isTop
              ? [
                  styles.sheetTop,
                  { paddingTop: insets.top + 10 },
                ]
              : [
                  styles.sheetBottom,
                  { bottom: bottomOffset },
                ],
            sheetStyle,
          ]}
        >
          {!isTop && <View style={styles.handle} />}

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>

          {isTop && (
            <View
              style={[
                styles.handle,
                styles.handleBottom,
              ]}
            />
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.55)",
  },

  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    paddingBottom: 28,
  },

  sheetBottom: {
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
  },

  sheetTop: {
    top: 0,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
    marginBottom: 14,
  },

  handleBottom: {
    marginBottom: 0,
    marginTop: 4,
  },
});