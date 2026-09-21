import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { moderateScale, verticalScale } from "react-native-size-matters";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { fontFor, isArabicText } from "../../lib/fonts";
import MarkdownContent from "./MarkdownContent";

const TRUNCATE_LENGTH = 600;

export default function AssistantMessage({
  text,
  streaming,
}: {
  text: string;
  streaming?: boolean;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const isArabic = isArabicText(text);
  const fontRegular = fontFor(isArabic ? "ar" : "en", "regular");
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);
  // 🔧 قراءة الرد بصوت مسموع -- ضغطة تشغّل، ضغطة تانية توقف. بيوقف
  // تلقائي كمان لو المكوّن اختفى (المستخدم غيّر شات مثلًا) عشان
  // الصوت مايفضلش شغال ورا المستخدم.
  const [isSpeaking, setIsSpeaking] = useState(false);

  const isLong = !streaming && text.length > TRUNCATE_LENGTH;
  const displayText = isLong && !expanded ? `${text.slice(0, TRUNCATE_LENGTH).trimEnd()}…` : text;

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  async function handleCopy() {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function handleListen() {
    console.log("[speech] button pressed, isSpeaking:", isSpeaking);
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    console.log("[speech] calling Speech.speak with text length:", text.length, "language:", isArabic ? "ar-SA" : "en-US");
    Speech.speak(text, {
      language: isArabic ? "ar-SA" : "en-US",
      onStart: () => console.log("[speech] onStart fired"),
      onDone: () => {
        console.log("[speech] onDone fired");
        setIsSpeaking(false);
      },
      onStopped: () => {
        console.log("[speech] onStopped fired");
        setIsSpeaking(false);
      },
      onError: (err: any) => {
        console.log("[speech] onError message:", err?.message);
        console.log("[speech] onError code:", err?.code);
        console.log("[speech] onError full:", JSON.stringify(err));
        setIsSpeaking(false);
      },
    });
  }

  function toggleFeedback(value: "up" | "down") {
    setFeedback((prev) => (prev === value ? null : value));
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.textRow}>
        <MarkdownContent content={displayText} />
        {streaming && <TypingCursor />}
      </View>

      {isLong && (
        <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={6}>
          <Text style={[styles.showMore, { fontFamily: fontRegular, color: colors.accentBlue }]}>
            {expanded ? t("message_show_less") : t("message_show_more")}
          </Text>
        </Pressable>
      )}

      {!streaming && (
        <View style={styles.actionsRow}>
          <ActionIcon icon={copied ? "check" : "copy"} onPress={handleCopy} />
          <ActionIcon icon={isSpeaking ? "volume-x" : "volume-2"} active={isSpeaking} onPress={handleListen} />
          <ActionIcon icon="thumbs-up" active={feedback === "up"} onPress={() => toggleFeedback("up")} />
          <ActionIcon icon="thumbs-down" active={feedback === "down"} onPress={() => toggleFeedback("down")} />
        </View>
      )}
    </View>
  );
}

function TypingCursor() {
  const colors = useColors();
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.15, { duration: 500, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[styles.cursor, { backgroundColor: colors.textPrimary }, style]} />;
}

function ActionIcon({
  icon,
  onPress,
  active,
}: {
  icon: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  active?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={styles.actionBtn}>
      <Feather name={icon} size={moderateScale(15)} color={active ? colors.accentBlue : colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: moderateScale(22),
    paddingHorizontal: moderateScale(4),
  },
  textRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    flexWrap: "wrap",
  },
  cursor: {
    width: moderateScale(7),
    height: moderateScale(15),
    marginBottom: moderateScale(3),
    marginLeft: moderateScale(2),
    borderRadius: 1,
  },
  showMore: {
    fontSize: moderateScale(13),
    marginTop: verticalScale(4),
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(4),
    marginTop: verticalScale(8),
  },
  actionBtn: {
    width: moderateScale(30),
    height: moderateScale(30),
    alignItems: "center",
    justifyContent: "center",
  },
});
