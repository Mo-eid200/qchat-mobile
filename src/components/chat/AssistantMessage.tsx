import { Feather } from "@expo/vector-icons";
import { select, tap } from "../../lib/haptics";
import { PressableScale } from "../../lib/motion";
import * as Clipboard from "expo-clipboard";
import { createAudioPlayer } from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { Pressable, Share, StyleSheet, Text, View } from "react-native";
import { moderateScale, verticalScale } from "react-native-size-matters";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { fontFor, isArabicText } from "../../lib/fonts";
import MarkdownContent from "./MarkdownContent";
import MessageMedia from "./MessageMedia";
import LimitCard from "./LimitCard";
import ConnectorActionCard from "./ConnectorActionCard";
import type { ConnectorAction } from "../../lib/api/plugins";
import type { ChatFile } from "../../types/chat";
import { fetchMessageTTS } from "../../lib/api/voiceChat";
import { getStoredToken } from "../../lib/api/authStorage";
import { useWorkspace } from "../../context/WorkspaceContext";

const TRUNCATE_LENGTH = 600;

export default function AssistantMessage({
  text,
  streaming,
  messageId,
  onOpenArtifact,
  images,
  videos,
  files,
  kind,
  actions,
  onRegenerate,
  onRetry,
}: {
  actions?: ConnectorAction[];
  /** shown on the latest reply: ask again for a new answer */
  onRegenerate?: () => void;
  /** shown on an error: send the same question again */
  onRetry?: () => void;
  text: string;
  streaming?: boolean;
  images?: string[];
  videos?: string[];
  files?: ChatFile[];
  kind?: "text" | "limit" | "error";
  // ✅ Stable per-message key for the persistent TTS cache in
  // voiceChat.ts — same audio file is reused on every replay
  // (including after an app restart) instead of re-fetching from
  // the backend each press.
  messageId?: string;
  onOpenArtifact?: (code: string, language: string) => void;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const { activeWorkspace } = useWorkspace();
  const isArabic = isArabicText(text);
  const fontRegular = fontFor(isArabic ? "ar" : "en", "regular");
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);
  // 🔧 قراءة الرد بصوت مسموع -- ضغطة تشغّل، ضغطة تانية توقف. بيوقف
  // تلقائي كمان لو المكوّن اختفى (المستخدم غيّر شات مثلًا) عشان
  // الصوت مايفضلش شغال ورا المستخدم.
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);

  const isLong = !streaming && text.length > TRUNCATE_LENGTH;
  const displayText = isLong && !expanded ? `${text.slice(0, TRUNCATE_LENGTH).trimEnd()}…` : text;

  function stopSpeaking() {
    playerRef.current?.pause();
    playerRef.current?.remove();
    playerRef.current = null;
    setIsSpeaking(false);
  }

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  async function handleCopy() {
    tap();
    await Clipboard.setStringAsync(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  // ✅ FIX: was using the device's built-in expo-speech engine — the
  // reply text never actually went to the backend at all, so this
  // bypassed OpenQCore's real TTS pipeline (billing, voice quality,
  // and consistency with the voice recording feature). Now calls
  // POST /voice/tts (same endpoint text-to-speech uses standalone,
  // no session/audio-file required) and plays the returned audio
  // through expo-audio, matching the voice pipeline's playback.
  async function handleListen() {
    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    setIsLoadingSpeech(true);
    try {
      const token = await getStoredToken();
      if (!token) return;
      const audioUri = await fetchMessageTTS(
        token,
        text,
        isArabic ? "ar" : "en",
        messageId,
        activeWorkspace ? "workspace" : "user",
        activeWorkspace?.id ?? null
      );
      if (!audioUri) return;

      const player = createAudioPlayer(audioUri);
      playerRef.current = player;
      player.addListener("playbackStatusUpdate", (status: any) => {
        if (status?.didJustFinish) {
          setIsSpeaking(false);
          playerRef.current = null;
        }
      });
      player.play();
      setIsSpeaking(true);
    } finally {
      setIsLoadingSpeech(false);
    }
  }

  function toggleFeedback(value: "up" | "down") {
    select();
    setFeedback((prev) => (prev === value ? null : value));
  }

  async function handleShare() {
    tap();
    try {
      await Share.share({ message: text });
    } catch {}
  }

  if (kind === "limit") return <LimitCard message={text} />;

  if (kind === "error") {
    return (
      <View style={[styles.errorRow, { backgroundColor: `${colors.destructive}14`, borderColor: `${colors.destructive}33` }]}>
        <Feather name="alert-circle" size={moderateScale(15)} color={colors.destructive} />
        <Text style={[styles.errorText, { fontFamily: fontRegular, color: colors.textPrimary }]}>{text}</Text>
        {onRetry && (
          <Pressable
            onPress={() => {
              tap();
              onRetry();
            }}
            hitSlop={8}
            style={[styles.retryBtn, { borderColor: colors.border, backgroundColor: colors.surfaceFloating }]}
            accessibilityRole="button"
          >
            <Feather name="rotate-ccw" size={13} color={colors.textPrimary} />
            <Text style={[styles.retryText, { fontFamily: fontRegular, color: colors.textPrimary }]}>{t("message_retry")}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <MessageMedia images={images} videos={videos} files={files} />
      {actions?.map((a) => <ConnectorActionCard key={a.id} action={a} />)}
      <View style={styles.textRow}>
        <MarkdownContent content={displayText} onOpenArtifact={onOpenArtifact} />
        {streaming && <TypingCursor />}
      </View>

      {isLong && (
        <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={6}>
          <Text style={[styles.showMore, { fontFamily: fontRegular, color: colors.accentBlue }]}>
            {expanded ? t("message_show_less") : t("message_show_more")}
          </Text>
        </Pressable>
      )}

      {!streaming && !!text && (
        <View style={styles.actionsRow}>
          <ActionIcon icon={copied ? "check" : "copy"} onPress={handleCopy} />
          <ActionIcon icon={isSpeaking ? "volume-x" : "volume-2"} active={isSpeaking} onPress={handleListen} />
          {onRegenerate && (
            <ActionIcon
              icon="rotate-ccw"
              label={t("message_regenerate")}
              onPress={() => {
                tap();
                onRegenerate();
              }}
            />
          )}
          <ActionIcon icon="thumbs-up" active={feedback === "up"} onPress={() => toggleFeedback("up")} />
          <ActionIcon icon="thumbs-down" active={feedback === "down"} onPress={() => toggleFeedback("down")} />
          <ActionIcon icon="share" onPress={handleShare} />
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
  label,
}: {
  icon: keyof typeof Feather.glyphMap;
  onPress?: () => void;
  active?: boolean;
  label?: string;
}) {
  const colors = useColors();
  return (
    <PressableScale onPress={onPress} hitSlop={8} style={styles.actionBtn} accessibilityRole="button" accessibilityLabel={label ?? icon}>
      <Feather name={icon} size={moderateScale(15)} color={active ? colors.textPrimary : colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: moderateScale(22),
    paddingHorizontal: moderateScale(4),
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: moderateScale(8),
    borderRadius: moderateScale(12),
    borderWidth: StyleSheet.hairlineWidth,
    padding: moderateScale(12),
    marginBottom: moderateScale(18),
  },
  errorText: { flex: 1, fontSize: moderateScale(13), lineHeight: moderateScale(19) },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    alignSelf: "center",
  },
  retryText: { fontSize: 12.5 },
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
