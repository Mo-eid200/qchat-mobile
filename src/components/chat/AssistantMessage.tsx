import { Feather, Ink } from "@/components/ink";
import { select, tap } from "../../lib/haptics";
import { PressableScale } from "../../lib/motion";
import * as Clipboard from "expo-clipboard";
import { createAudioPlayer } from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { fontFor, isArabicText } from "../../lib/fonts";
import MarkdownContent from "./MarkdownContent";
import MessageMedia from "./MessageMedia";
import ImageForming from "./ImageForming";

const MEDIA_TOOLS: Record<string, "image" | "video"> = { generate_image: "image", edit_image: "image", generate_video: "video" };
import LimitCard from "./LimitCard";
import ConnectorActionCard from "./ConnectorActionCard";
import type { ConnectorAction } from "../../lib/api/plugins";
import type { ChatFile } from "../../types/chat";
import { fetchMessageTTS } from "../../lib/api/voiceChat";
import { splitForSpeech, toSpeechText } from "../../lib/speechChunks";
import type { ChatStep, ClarifyCard, ForgeRun, IrisCard } from "../../types/chat";
import StepsLog from "./StepsLog";
import ClarifyQuestions from "./ClarifyQuestions";
import { ForgeRunCard, IrisResultCard } from "./ToolResultCards";
import ReportSheet from "./ReportSheet";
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
  steps,
  clarify,
  forge,
  iris,
  onAnswer,
  answered,
  sessionId,
}: {
  /** the chat this reply belongs to (sent with a report) */
  sessionId?: string | null;
  steps?: ChatStep[];
  clarify?: ClarifyCard;
  forge?: ForgeRun[];
  iris?: IrisCard[];
  /** answer Quark's questions (sent as the next message) */
  onAnswer?: (text: string) => void;
  /** the questions were already answered */
  answered?: boolean;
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
  // once the reply is complete its emoji move, one time
  const [wasStreaming, setWasStreaming] = useState(!!streaming);
  const [justWritten, setJustWritten] = useState(false);
  if (wasStreaming !== !!streaming) {
    setWasStreaming(!!streaming);
    setJustWritten(!streaming);
  }
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);
  // 🔧 قراءة الرد بصوت مسموع -- ضغطة تشغّل، ضغطة تانية توقف. بيوقف
  // تلقائي كمان لو المكوّن اختفى (المستخدم غيّر شات مثلًا) عشان
  // الصوت مايفضلش شغال ورا المستخدم.
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  // Bumped on every start/stop, so a read-aloud that was stopped never
  // carries on to its next piece.
  const speechRunRef = useRef(0);

  const isLong = !streaming && text.length > TRUNCATE_LENGTH;
  const displayText = isLong && !expanded ? `${text.slice(0, TRUNCATE_LENGTH).trimEnd()}…` : text;

  function stopSpeaking() {
    speechRunRef.current += 1;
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
  // Read-aloud in pieces: the first short piece is voiced and starts playing
  // at once while the next ones are made in the background, instead of
  // waiting for the whole reply to be voiced (and failing past 5000 chars).
  // Each piece is cached per message, so a second listen plays instantly.
  async function handleListen() {
    if (isSpeaking || isLoadingSpeech) {
      stopSpeaking();
      setIsLoadingSpeech(false);
      return;
    }
    const run = ++speechRunRef.current;
    const chunks = splitForSpeech(toSpeechText(text));
    if (chunks.length === 0) return;
    setIsLoadingSpeech(true);

    const token = await getStoredToken();
    if (!token || run !== speechRunRef.current) {
      setIsLoadingSpeech(false);
      return;
    }
    const spaceType = activeWorkspace ? "workspace" : "user";
    const workspaceId = activeWorkspace?.id ?? null;
    const fetches: ReturnType<typeof fetchMessageTTS>[] = [];
    const fetchPiece = (i: number) => {
      if (i < chunks.length && !fetches[i]) {
        fetches[i] = fetchMessageTTS(
          token,
          chunks[i],
          isArabicText(chunks[i]) ? "ar" : undefined, // other languages: the voice follows the text
          messageId ? `${messageId}.p${i}` : undefined,
          spaceType,
          workspaceId
        );
      }
    };

    // Same playback as voice-chat replies: go on once the clip ends, fails,
    // or never starts, so one bad clip can't stall the rest.
    const playUri = (uri: string) =>
      new Promise<void>((resolve) => {
        let done = false;
        let guard: ReturnType<typeof setTimeout> | null = null;
        let player: ReturnType<typeof createAudioPlayer> | null = null;
        const finish = () => {
          if (done) return;
          done = true;
          if (guard) clearTimeout(guard);
          try {
            player?.remove();
          } catch {}
          if (playerRef.current === player) playerRef.current = null;
          resolve();
        };
        try {
          player = createAudioPlayer(uri);
        } catch {
          return finish();
        }
        playerRef.current = player;
        guard = setTimeout(finish, 15000);
        player.addListener("playbackStatusUpdate", (status: any) => {
          if (status?.isLoaded && status?.duration > 0 && guard) {
            clearTimeout(guard);
            guard = setTimeout(finish, (status.duration + 2) * 1000);
          }
          if (status?.didJustFinish || status?.playbackState === "failed" || status?.error) finish();
        });
        try {
          player.play();
        } catch {
          finish();
        }
      });

    try {
      fetchPiece(0);
      fetchPiece(1);
      for (let i = 0; i < chunks.length; i++) {
        const result = await fetches[i];
        if (run !== speechRunRef.current) return;
        fetchPiece(i + 2); // stay two pieces ahead
        if ("error" in result) {
          if (result.error === "limit" || i === 0) {
            // nothing could be voiced: say so instead of failing silently
            setSpeechError(result.error === "limit" ? t("listen_limit") : t("listen_failed"));
            setTimeout(() => setSpeechError(null), 3500);
            return;
          }
          continue; // a later piece that failed is skipped, not the whole reply
        }
        const uri = result.uri;
        setIsLoadingSpeech(false);
        setIsSpeaking(true);
        await playUri(uri);
        if (run !== speechRunRef.current) return;
      }
    } finally {
      if (run === speechRunRef.current) {
        setIsSpeaking(false);
        setIsLoadingSpeech(false);
      }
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

  // a picture or video being made right now: the forming card until it arrives
  const runningMedia = streaming ? steps?.find((st) => st.state === "running" && MEDIA_TOOLS[st.tool]) : undefined;
  const formingKind = runningMedia ? MEDIA_TOOLS[runningMedia.tool] : null;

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
      {!!steps?.length && <StepsLog steps={steps} />}
      {formingKind && <ImageForming kind={formingKind} />}
      <MessageMedia images={images} videos={videos} files={files} downloadable />
      {actions?.map((a) => <ConnectorActionCard key={a.id} action={a} />)}
      {forge?.map((r, i) => <ForgeRunCard key={`f${i}`} run={r} ar={isArabic} />)}
      {iris?.map((c, i) => <IrisResultCard key={`i${i}`} card={c} ar={isArabic} />)}
      {!!displayText && (
        <View style={styles.textRow}>
          <View style={styles.textCol}>
            <MarkdownContent content={displayText} onOpenArtifact={onOpenArtifact} playEmoji={justWritten} />
          </View>
        </View>
      )}
      {streaming && !!displayText && <WritingPen flip={isArabic} />}
      {!!clarify && <ClarifyQuestions card={clarify} answered={answered} onAnswer={onAnswer} />}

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
          <ActionIcon
            icon={isLoadingSpeech ? "loader" : isSpeaking ? "volume-x" : "volume-2"}
            active={isSpeaking || isLoadingSpeech}
            onPress={handleListen}
          />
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
          <ActionIcon icon="flag" label={t("report_action")} onPress={() => setReportOpen(true)} />
        </View>
      )}
      <ReportSheet visible={reportOpen} onClose={() => setReportOpen(false)} excerpt={text} messageId={messageId} sessionId={sessionId} />
      {!!speechError && (
        <Text style={[styles.speechError, { color: colors.textMuted, fontFamily: fontRegular }]}>{speechError}</Text>
      )}
    </View>
  );
}

/** The pen under the last line while the reply is being written; it faces the way the text runs. */
function WritingPen({ flip }: { flip: boolean }) {
  const colors = useColors();
  return (
    <View style={[styles.pen, flip ? styles.penFlip : null]}>
      <Ink name="penning" play size={moderateScale(28)} color={colors.textPrimary} />
    </View>
  );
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
  },
  textCol: { flex: 1, minWidth: 0 },
  pen: { marginTop: moderateScale(2), alignSelf: "flex-start" },
  penFlip: { alignSelf: "flex-end", transform: [{ scaleX: -1 }] },
  showMore: {
    fontSize: moderateScale(13),
    marginTop: verticalScale(4),
  },
  speechError: { fontSize: moderateScale(12), marginTop: 4 },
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
