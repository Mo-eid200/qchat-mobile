import { Feather, ActivityIndicator } from "@/components/ink";
import { tap } from "../lib/haptics";
import Animated from "react-native-reanimated";
import { enterFade, exitFade, glide } from "../lib/motion";
import ComposerNotices, { type ComposerNotice } from "./chat/ComposerNotices";
import { getDefaultModel, getRecentEmoji, saveRecentEmoji } from "../lib/prefs";
import { EmojiKeyboard, parse, typed } from "./emoji";
import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { Alert, BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Text, TextInput } from "./ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { FONT_BODY, FONT_CAPTION, RADIUS_FULL, RADIUS_LG, SPACE_MD, SPACE_SM } from "../constants/sizes";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { useModelsQuery } from "../hooks/useModelsQuery";
import { useVoiceChat, type VoiceTurn } from "../hooks/useVoiceChat";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import AttachMenuSheet from "./AttachMenuSheet";
import { type EffortLevel } from "./EffortSelectSheet";
import ConnectedAppsSheet from "./settings/ConnectedAppsSheet";
import * as Clipboard from "expo-clipboard";
import { File, Paths } from "expo-file-system";
import ModelSelectSheet from "./ModelSelectSheet";
import { defaultModel } from "../lib/modelLevels";
import { VoiceOrbOverlay } from "./VoiceOrbOverlay";

export type ChatAttachment = {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

export type ComposerHandle = {
  focus: () => void;
  /** puts text in the box and focuses it (editing a sent message) */
  fill: (text: string) => void;
  modelId: () => string | null;
};

export default function ChatFooterBar({
  onSend,
  thinkingMode = true,
  onHeightChange,
  ensureSession,
  onVoiceMessages,
  quotaMessage,
  sending = false,
  onStop,
  controlRef,
  notices = [],
  onLinkChat,
  linkedChats = [],
  onUnlinkChat,
}: {
  onSend: (
  text: string,
  modelId: string,
  effort: EffortLevel,
  attachments: ChatAttachment[]
) => void;
  thinkingMode?: boolean;
  onHeightChange?: (height: number) => void;
  ensureSession: (token: string) => Promise<string | null>;
  onVoiceMessages: (turn: VoiceTurn) => void;
  // ✅ Same banner slot the mic's WALLET_EXHAUSTED/FREE_LIMIT_REACHED
  // message already uses — typed-chat quota errors from
  // useChatStream now share the exact same single red banner instead
  // of also appearing as a bubble in the chat.
  quotaMessage?: string | null;
  /** a reply is on its way: the send button becomes Stop */
  sending?: boolean;
  onStop?: () => void;
  /** lets the chat screen focus the box, fill it in (edit) and read the model */
  controlRef?: React.Ref<ComposerHandle>;
  /** short notes above the box: usage, long chat, memory updated, queued message */
  notices?: ComposerNotice[];
  /** "Link a chat" in the + menu */
  onLinkChat?: () => void;
  /** chats linked to this one (shown as chips until sent) */
  linkedChats?: { id: string; title: string }[];
  onUnlinkChat?: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const [text, setText] = useState("");
  const inputRef = useRef<TextInput>(null);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [modelId, setModelId] = useState<string | null>(null);
  const [effort, setEffort] = useState<EffortLevel>("medium");
  const voiceQuotaMessage: string | null = null;
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);

  // ── emoji: its keyboard takes the place of the phone's ──
  const { height: windowHeight } = useWindowDimensions();
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [emojiSearching, setEmojiSearching] = useState(false);
  const [recentEmoji, setRecentEmoji] = useState<string[]>([]);
  const caret = useRef({ start: 0, end: 0 });

  useEffect(() => {
    if (!emojiOpen) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      setEmojiOpen(false);
      return true;
    });
    return () => back.remove();
  }, [emojiOpen]);

  function toggleEmoji() {
    tap();
    if (emojiOpen) {
      setEmojiOpen(false);
      inputRef.current?.focus();
      return;
    }
    getRecentEmoji().then(setRecentEmoji);
    Keyboard.dismiss();
    setEmojiOpen(true);
  }

  function replaceAtCaret(from: number, to: number, value: string) {
    setText((cur) => cur.slice(0, from) + value + cur.slice(to));
    caret.current = { start: from + value.length, end: from + value.length };
  }

  function pickEmoji(value: string, { char }: { char: string }) {
    const { start, end } = caret.current;
    replaceAtCaret(Math.min(start, text.length), Math.min(end, text.length), value);
    // the row at the top stays put while it's being used; it's up to date the next time it opens
    getRecentEmoji().then((list) => saveRecentEmoji([char, ...list.filter((x) => x !== char)]));
  }

  function deleteBack() {
    const end = Math.min(caret.current.end, text.length);
    const start = Math.min(caret.current.start, end);
    if (start !== end) return replaceAtCaret(start, end, "");
    if (!end) return;
    replaceAtCaret(lastCharStart(text.slice(0, end)), end, "");
  }

  /** ":)" and ":fire:" turn into emoji when a space follows them */
  function handleChangeText(next: string) {
    const typing = next.length === text.length + 1 && /\s$/.test(next) && next.startsWith(text) && !next.includes("`");
    setText(typing ? typed(next.slice(0, -1)) + next.slice(-1) : next);
  }

  const { activeAgentId } = useAgentRuntime();
  const { activeWorkspace } = useWorkspace();
  const modelsQuery = useModelsQuery(activeWorkspace?.id ?? null, activeAgentId);
  const models = modelsQuery.data ?? [];

  // start on the default model chosen in Settings (if it's available here)
  useEffect(() => {
    if (modelId || models.length === 0) return;
    let alive = true;
    getDefaultModel().then((saved) => {
      if (!alive) return;
      setModelId(saved && models.some((m) => m.id === saved) ? saved : defaultModel(models).id);
    });
    return () => {
      alive = false;
    };
  }, [modelId, models]);

  // 🔧 نفس Session بتاعة الشات النصي بالظبط -- المايك مش نظام منفصل.
  const {
    isRecording,
    isProcessing: voiceProcessing,
    isSpeaking: voiceSpeaking,
    voiceStage,
    voiceDetail,
    micLevel,
    error: voiceError,
    startRecording,
    stopRecordingAndSend,
    cancelRecording,
    stopSpeaking,
  } = useVoiceChat({
    ensureSession,
    modelId,
    activeSpaceType: activeWorkspace ? "workspace" : "user",
    activeWorkspaceId: activeWorkspace?.id ?? null,
    onMessages: onVoiceMessages,
    // ✅ FIX: was never passed at all — the hook's WALLET_EXHAUSTED/
    // FREE_LIMIT_REACHED branch called onQuotaExceeded?.() into thin
    // air, so isProcessing just silently dropped to false with the
    // orb vanishing and NO message shown, regardless of whether the
    // cause was the daily quota or the wallet balance. This surfaces
    // it through the same voiceError banner the mic already uses for
    // other errors, until a proper upgrade-prompt UI (matching the
    // web's) is built for mobile.
    // a limit now shows as the upgrade card in the chat, like typed messages
    onQuotaExceeded: () => {},
  });

  useImperativeHandle(
    controlRef,
    () => ({
      focus: () => inputRef.current?.focus(),
      fill: (value: string) => {
        setText(value);
        setTimeout(() => inputRef.current?.focus(), 60);
      },
      modelId: () => modelId,
    }),
    [modelId]
  );

  const selectedModel = models.find((m) => m.id === modelId);
  const hasText = text.trim().length > 0;
  const canSend = hasText || attachments.length > 0;
  // typing during a reply turns Stop back into Send (the message waits its turn)
  const showStop = sending && !canSend;

  function handleSend() {
  // while a reply is on its way the message still goes in: it waits and is
  // sent right after, answered in context (like Claude)
  if (!canSend || !modelId) return;
  tap();

  const out = text.trim();
  onSend(
    // a shortcut that ends the message; long texts and code stay exactly as written
    out.length < 600 && !out.includes("`") ? typed(out) : out,
    modelId,
    effort,
    attachments
  );

  setText("");
  caret.current = { start: 0, end: 0 };
  setAttachments([]);
}

const MAX_ATTACHMENTS = 10;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

function addAttachments(items: ChatAttachment[]) {
  const tooBig = items.filter((a) => (a.size ?? 0) > MAX_FILE_BYTES);
  const ok = items.filter((a) => (a.size ?? 0) <= MAX_FILE_BYTES);
  if (tooBig.length) Alert.alert(t("attach_too_big_title"), t("attach_too_big_body"));
  setAttachments((current) => [...current, ...ok].slice(0, MAX_ATTACHMENTS));
  setAttachSheetOpen(false);
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** a picture on the clipboard is attached; text goes into the message box */
async function handlePaste() {
  try {
    if (await Clipboard.hasImageAsync()) {
      const img = await Clipboard.getImageAsync({ format: "png" });
      if (img?.data) {
        const base64 = img.data.replace(/^data:image\/\w+;base64,/, "");
        const file = new File(Paths.cache, `pasted-${Date.now()}.png`);
        file.write(base64, { encoding: "base64" });
        addAttachments([{ id: newId(), uri: file.uri, name: file.name, mimeType: "image/png", size: file.size ?? undefined }]);
        return;
      }
    }
    const clip = await Clipboard.getStringAsync();
    if (clip) {
      setText((cur) => (cur ? `${cur}${cur.endsWith(" ") ? "" : " "}${clip}` : clip));
      setAttachSheetOpen(false);
      return;
    }
    Alert.alert(t("attach_paste"), t("attach_paste_empty"));
  } catch {
    Alert.alert(t("attach_paste"), t("attach_paste_empty"));
  }
}

async function handleCameraPress() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(t("attach_permission_title"), t("attach_camera_permission"));
    return;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85, allowsEditing: false });
  if (result.canceled || !result.assets?.length) return;
  const asset = result.assets[0];
  addAttachments([
    {
      id: newId(),
      uri: asset.uri,
      name: asset.fileName ?? `photo-${Date.now()}.jpg`,
      mimeType: asset.mimeType ?? "image/jpeg",
      size: asset.fileSize,
    },
  ]);
}

async function handlePhotosPress() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images", "videos"],
    allowsMultipleSelection: true,
    selectionLimit: MAX_ATTACHMENTS - attachments.length,
    quality: 0.85,
  });
  if (result.canceled || !result.assets?.length) return;
  addAttachments(
    result.assets.map((asset) => ({
      id: newId(),
      uri: asset.uri,
      name: asset.fileName ?? (asset.type === "video" ? `video-${Date.now()}.mp4` : `photo-${Date.now()}.jpg`),
      mimeType: asset.mimeType ?? (asset.type === "video" ? "video/mp4" : "image/jpeg"),
      size: asset.fileSize,
    }))
  );
}

async function handleFilesPress() {
  const result = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
    type: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/*",
      "application/json",
      "text/csv",
      "image/*",
    ],
  });
  if (result.canceled || !result.assets?.length) return;
  addAttachments(
    result.assets.map((asset) => ({
      id: newId(),
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType ?? "application/octet-stream",
      size: asset.size,
    }))
  );
}

function removeAttachment(id: string) {
  setAttachments((current) => current.filter((a) => a.id !== id));
}
  const footerBottomPadding = Math.max(insets.bottom, verticalScale(6)) + verticalScale(8);

  return (
    <View
      style={[styles.wrap, { paddingBottom: footerBottomPadding, backgroundColor: colors.surface }]}
      onLayout={(e) => onHeightChange?.(e.nativeEvent.layout.height)}
    >
      <ComposerNotices notices={notices} />

      {linkedChats.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsWrap}>
          {linkedChats.map((c) => (
            <Animated.View key={c.id} entering={enterFade()} exiting={exitFade} layout={glide} style={[styles.linkChip, { backgroundColor: colors.surfaceFloating }]}>
              <Feather name="git-merge" size={moderateScale(12)} color="#B46BFF" />
              <Text style={[styles.chipName, { fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={1}>
                {c.title || "Untitled"}
              </Text>
              {onUnlinkChat && (
                <Pressable onPress={() => onUnlinkChat(c.id)} hitSlop={8} accessibilityLabel={t("attach_remove")}>
                  <Feather name="x" size={moderateScale(12)} color={colors.textMuted} />
                </Pressable>
              )}
            </Animated.View>
          ))}
        </ScrollView>
      )}

      {attachments.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsWrap}>
          {attachments.map((a) => (
            <Animated.View key={a.id} entering={enterFade()} exiting={exitFade} layout={glide} style={[styles.chip, { backgroundColor: colors.surfaceFloating }]}>
              {a.mimeType.startsWith("image/") ? (
                <Image source={{ uri: a.uri }} style={styles.chipThumb} contentFit="cover" />
              ) : (
                <View style={[styles.chipIcon, { backgroundColor: `${colors.accentBlue}22` }]}>
                  <Feather name="file-text" size={moderateScale(16)} color={colors.accentBlue} />
                </View>
              )}
              {!a.mimeType.startsWith("image/") && (
                <Text style={[styles.chipName, { fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={1}>
                  {a.name}
                </Text>
              )}
              <Pressable
                onPress={() => removeAttachment(a.id)}
                hitSlop={8}
                style={styles.chipRemove}
                accessibilityLabel={t("attach_remove")}
              >
                <Feather name="x" size={moderateScale(12)} color="#fff" />
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>
      )}

      <View style={styles.inputRow}>
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={handleChangeText}
          onSelectionChange={(e) => {
            caret.current = e.nativeEvent.selection;
          }}
          onFocus={() => setEmojiOpen(false)}
          placeholder={t("footer_input_placeholder")}
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, { fontFamily: fontRegular, color: colors.textPrimary }]}
          multiline
        />
      </View>

      {voiceError || voiceQuotaMessage || quotaMessage ? (
        <Text style={[styles.voiceError, { fontFamily: fontRegular, color: colors.destructive }]}>
          {voiceError || voiceQuotaMessage || quotaMessage}
        </Text>
      ) : null}

      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.plusBtn, { backgroundColor: colors.surfaceFloating }]}
          onPress={() => setAttachSheetOpen(true)}
        >
          <Feather name="plus" size={moderateScale(20)} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          style={[styles.plusBtn, { backgroundColor: emojiOpen ? `${colors.accentBlue}33` : colors.surfaceFloating }]}
          onPress={toggleEmoji}
          accessibilityRole="button"
          accessibilityLabel="Emoji"
          accessibilityState={{ expanded: emojiOpen }}
        >
          <Feather name="smile" size={moderateScale(19)} color={emojiOpen ? colors.accentBlue : colors.textSecondary} />
        </Pressable>

        <Pressable
          style={[styles.modelPill, { backgroundColor: colors.surfaceFloating }]}
          onPress={() => setModelSheetOpen(true)}
        >
          <Text numberOfLines={1} style={[styles.modelPillText, { fontFamily: fontSemibold, color: "rgba(255,255,255,0.75)" }]}>
            {selectedModel?.name ?? "..."}
            {selectedModel ? (
              <Text style={[styles.modelPillText, { fontFamily: fontSemibold, color: colors.accentBlue }]}>
                {` ${selectedModel.generationLabel}`}
              </Text>
            ) : null}
          </Text>
        </Pressable>

        <View style={{ flex: 1 }} />

        {/* 🔧 المايك -- تسجيل حقيقي (expo-audio) + Pipeline كامل
            (تفريغ نصي + رد نصي + صوت الرد). أحمر ونابض وقت التسجيل،
            مؤشر تحميل وقت معالجة الرد. */}
        <Pressable
          style={[styles.iconBtn, isRecording && { backgroundColor: `${colors.destructive}22` }]}
          onPress={startRecording}
          disabled={voiceProcessing || voiceSpeaking}
        >
          {voiceProcessing ? (
            <ActivityIndicator size="small" color={colors.textSecondary} />
          ) : (
            <Feather name="mic" size={moderateScale(18)} color={isRecording ? colors.destructive : colors.textSecondary} />
          )}
        </Pressable>

        <Pressable
          style={[
            styles.sendBtn,
            { backgroundColor: showStop ? colors.textPrimary : canSend ? colors.accentOrange : colors.surfaceFloating },
          ]}
          onPress={
            showStop
              ? () => {
                  tap();
                  onStop?.();
                }
              : handleSend
          }
          disabled={!showStop && !canSend}
          accessibilityRole="button"
          accessibilityLabel={showStop ? t("composer_stop") : t("composer_send")}
        >
          {showStop ? (
            <View style={[styles.stopSquare, { backgroundColor: colors.surface }]} />
          ) : (
            <Feather name="arrow-up" size={moderateScale(18)} color={canSend ? "#fff" : colors.textSecondary} />
          )}
        </Pressable>
      </View>

      {emojiOpen && (
        <Animated.View
          entering={enterFade()}
          style={[styles.emojiPanel, { height: emojiSearching ? 190 : Math.round(Math.min(340, Math.max(230, windowHeight * 0.4))) }]}
        >
          <EmojiKeyboard
            onPick={pickEmoji}
            onDelete={deleteBack}
            onSearching={setEmojiSearching}
            recent={recentEmoji}
            dark={colors.bg === "#0a0a0b"}
          />
        </Animated.View>
      )}

      <ModelSelectSheet
        visible={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
        models={models}
        selectedId={modelId ?? ""}
        onSelect={(id) => {
          setModelId(id);
          setModelSheetOpen(false);
        }}
      />

      <AttachMenuSheet
        visible={attachSheetOpen}
        onClose={() => setAttachSheetOpen(false)}
        onLinkChatPress={
          onLinkChat
            ? () => {
                setAttachSheetOpen(false);
                setTimeout(onLinkChat, 280);
              }
            : undefined
        }
        onConnectorsPress={() => {
          setAttachSheetOpen(false);
          setTimeout(() => setAppsOpen(true), 260);
        }}
        onPastePress={handlePaste}
        onCameraPress={handleCameraPress}
        onPhotosPress={handlePhotosPress}
        onFilesPress={handleFilesPress}
      />

      <ConnectedAppsSheet visible={appsOpen} onClose={() => setAppsOpen(false)} />

      <VoiceOrbOverlay
        isRecording={isRecording}
        isProcessing={voiceProcessing}
        isSpeaking={voiceSpeaking}
        voiceStage={voiceStage}
        voiceDetail={voiceDetail}
        micLevel={micLevel}
        onCancel={cancelRecording}
        onSend={stopRecordingAndSend}
        onStopSpeaking={stopSpeaking}
      />
    </View>
  );
}

/** where the last thing a person sees as one character begins: an emoji goes whole, a stronger one (🔥🔥🔥) too */
function lastCharStart(text: string): number {
  const last = parse(text).at(-1);
  if (last && typeof last !== "string") return text.length - last.raw.length;
  const pair = /[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(text);
  return Math.max(0, text.length - (pair ? 2 : 1));
}

const styles = StyleSheet.create({
  emojiPanel: { marginTop: SPACE_SM, marginHorizontal: -SPACE_MD + 6, borderRadius: 18, overflow: "hidden" },
  linkChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, maxWidth: 220 },
  wrap: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    borderTopLeftRadius: RADIUS_LG,
    borderTopRightRadius: RADIUS_LG,
    paddingHorizontal: SPACE_MD,
    paddingTop: SPACE_SM + verticalScale(4),
    zIndex: 100,
  },
  inputRow: { marginBottom: SPACE_SM },
  input: {
    fontSize: FONT_BODY,
    maxHeight: verticalScale(120),
    minHeight: verticalScale(22),
    paddingHorizontal: scale(2),
  },
  voiceError: {
    fontSize: moderateScale(11),
    marginBottom: verticalScale(4),
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(8),
  },
  plusBtn: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: RADIUS_FULL,
    alignItems: "center",
    justifyContent: "center",
  },
  modelPill: {
    borderRadius: RADIUS_FULL,
    paddingHorizontal: SPACE_MD - scale(2),
    paddingVertical: SPACE_SM,
    flexShrink: 1, // narrow phones: the name shortens, the buttons keep their size
  },
  modelPillText: { fontSize: FONT_CAPTION, fontWeight: "500" },
  modelPillGlow: {
    textShadowColor: "rgba(255,255,255,0.55)",
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
  iconBtn: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: RADIUS_FULL,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsWrap: { marginBottom: SPACE_SM, marginHorizontal: -scale(2) },
  chips: { gap: scale(8), paddingHorizontal: scale(2) },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: moderateScale(12),
    padding: moderateScale(4),
    paddingRight: moderateScale(26),
    maxWidth: scale(200),
  },
  chipThumb: { width: moderateScale(44), height: moderateScale(44), borderRadius: moderateScale(9) },
  chipIcon: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(9),
    alignItems: "center",
    justifyContent: "center",
  },
  chipName: { fontSize: moderateScale(12), marginLeft: scale(8), flexShrink: 1 },
  chipRemove: {
    position: "absolute",
    top: moderateScale(4),
    right: moderateScale(4),
    width: moderateScale(18),
    height: moderateScale(18),
    borderRadius: moderateScale(9),
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  stopSquare: { width: moderateScale(11), height: moderateScale(11), borderRadius: 2 },
  sendBtn: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: RADIUS_FULL,
    alignItems: "center",
    justifyContent: "center",
  },
});
