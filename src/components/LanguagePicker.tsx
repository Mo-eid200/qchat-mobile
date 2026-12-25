import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { LANGUAGES, useLanguage, type LangCode } from "../context/LanguageContext";
import { fontFor } from "../lib/fonts";
import { useAppFont } from "../lib/useAppFont";
import { useColors } from "../constants/colors";

const RADIUS = 110;
const CHIP_SIZE = 56;

function computeChipPosition(index: number, total: number) {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Math.cos(angle) * RADIUS,
    y: Math.sin(angle) * RADIUS,
  };
}

function LanguageChip({
  index,
  total,
  code,
  native,
  isActive,
  isOpen,
  onSelect,
}: {
  index: number;
  total: number;
  code: LangCode;
  native: string;
  isActive: boolean;
  isOpen: boolean;
  onSelect: () => void;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const pos = computeChipPosition(index, total);

  const nativeFont = fontFor(code, "regular");
  const colors = useColors();
  const fontBold = useAppFont("bold");

  useEffect(() => {
    Animated.timing(progress, {
      toValue: isOpen ? 1 : 0,
      duration: 380,
      delay: isOpen ? index * 35 : 0,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: true,
    }).start();
  }, [isOpen]);

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, pos.x] });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, pos.y] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ["-70deg", "0deg"] });
  const opacity = progress;

  return (
    <Animated.View
      pointerEvents={isOpen ? "auto" : "none"}
      style={[
        styles.chipWrap,
        {
          opacity,
          transform: [{ translateX }, { translateY }, { scale }, { rotate }],
        },
      ]}
    >
      <Pressable
        onPress={onSelect}
        style={[
          styles.chip,
          { backgroundColor: `${colors.textPrimary}0F`, borderColor: `${colors.textPrimary}26` },
          isActive && { backgroundColor: colors.accentBlue, borderColor: colors.accentBlue },
        ]}
      >
        <Text
          style={[
            styles.chipCode,
            { fontFamily: fontBold, color: isActive ? "#0a0e1a" : colors.textPrimary },
          ]}
        >
          {code.toUpperCase()}
        </Text>
        <Text
          style={[
            styles.chipNative,
            { fontFamily: nativeFont, color: isActive ? "#0a0e1a" : colors.textMuted },
          ]}
          numberOfLines={1}
        >
          {native}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function LanguagePickerOverlay({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { language, setLanguage, ready } = useLanguage();
  const backdropProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(backdropProgress, {
      toValue: visible ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  function handleSelect(code: LangCode) {
    setLanguage(code);
    onClose();
  }

  if (!ready || !visible) return null;

  return (
    <Pressable style={styles.overlay} onPress={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: backdropProgress }]} />

      <View style={styles.menuCenter} pointerEvents="box-none">
        {LANGUAGES.map((lang, i) => (
          <LanguageChip
            key={lang.code}
            index={i}
            total={LANGUAGES.length}
            code={lang.code}
            native={lang.native}
            isActive={lang.code === language}
            isOpen={visible}
            onSelect={() => handleSelect(lang.code)}
          />
        ))}
      </View>
    </Pressable>
  );
}

export default function LanguagePicker() {
  const { language, ready } = useLanguage();
  const colors = useColors();
  const fontBold = useAppFont("bold");
  const [open, setOpen] = useState(false);
  const triggerRotate = useRef(new Animated.Value(0)).current;

  function toggle() {
    const next = !open;
    setOpen(next);
    Animated.timing(triggerRotate, {
      toValue: next ? 1 : 0,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  if (!ready) return null;

  const triggerRotateDeg = triggerRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "45deg"],
  });

  const activeLang = LANGUAGES.find((l) => l.code === language)!;

  return (
    <>
      <View style={styles.triggerContainer}>
        <Pressable
          onPress={toggle}
          style={[styles.trigger, { backgroundColor: `${colors.textPrimary}14`, borderColor: `${colors.textPrimary}26` }]}
        >
          <Animated.Text
            style={[
              styles.triggerText,
              { fontFamily: fontBold, color: colors.accentBlue, transform: [{ rotate: triggerRotateDeg }] },
            ]}
          >
            {activeLang.code.toUpperCase()}
          </Animated.Text>
        </Pressable>
      </View>

      <LanguagePickerOverlay visible={open} onClose={toggle} />
    </>
  );
}

const styles = StyleSheet.create({
  triggerContainer: {
    position: "absolute",
    top: 50,
    right: 24,
    zIndex: 50,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(5,7,15,0.75)",
  },
  menuCenter: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  trigger: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  triggerText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  chipWrap: {
    position: "absolute",
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipCode: {
    fontSize: 12,
  },
  chipNative: {
    fontSize: 8,
    marginTop: 1,
  },
});
