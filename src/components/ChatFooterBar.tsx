import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, scale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { FONT_BODY, FONT_CAPTION, RADIUS_FULL, RADIUS_LG, SPACE_MD, SPACE_SM } from "../constants/sizes";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { useModelsQuery } from "../hooks/useModelsQuery";
import { useVoiceChat } from "../hooks/useVoiceChat";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import AttachMenuSheet from "./AttachMenuSheet";
import EffortSelectSheet, { type EffortLevel } from "./EffortSelectSheet";
import ModelSelectSheet from "./ModelSelectSheet";
import { VoiceOrbOverlay } from "./VoiceOrbOverlay";

export type ChatAttachment = {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

export default function ChatFooterBar({
  onSend,
  thinkingMode = true,
  onHeightChange,
  ensureSession,
  onVoiceMessages,
  quotaMessage,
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
  onVoiceMessages: (userText: string, assistantText: string) => void;
  // ✅ Same banner slot the mic's WALLET_EXHAUSTED/FREE_LIMIT_REACHED
  // message already uses — typed-chat quota errors from
  // useChatStream now share the exact same single red banner instead
  // of also appearing as a bubble in the chat.
  quotaMessage?: string | null;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [modelId, setModelId] = useState<string | null>(null);
  const [effort, setEffort] = useState<EffortLevel>("medium");
  const [effortSheetOpen, setEffortSheetOpen] = useState(false);
  const [voiceQuotaMessage, setVoiceQuotaMessage] = useState<string | null>(null);
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [research, setResearch] = useState(false);
  const [webSearch, setWebSearch] = useState(true);

  const { activeAgentId } = useAgentRuntime();
  const { activeWorkspace } = useWorkspace();
  const modelsQuery = useModelsQuery(activeWorkspace?.id ?? null, activeAgentId);
  const models = modelsQuery.data ?? [];

  useEffect(() => {
    if (!modelId && models.length > 0) setModelId(models[0].id);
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
    onQuotaExceeded: () => {
      setVoiceQuotaMessage(
        "You've reached today's free limit or your Q-Power balance is exhausted. Please upgrade your plan."
      );
    },
  });

  const selectedModel = models.find((m) => m.id === modelId);
  const hasText = text.trim().length > 0;
  const canSend = hasText || attachments.length > 0;

  function handleSend() {
  if (!canSend || !modelId) return;

  onSend(
    text.trim(),
    modelId,
    effort,
    attachments
  );

  setText("");
  setAttachments([]);
}

async function handleCameraPress() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    return;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    quality: 0.9,
    allowsEditing: false,
  });

  if (result.canceled || !result.assets?.length) {
    return;
  }

  const asset = result.assets[0];

  const attachment: ChatAttachment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}.jpg`,
    mimeType: asset.mimeType ?? "image/jpeg",
    size: asset.fileSize,
  };

  setAttachments((current) => [...current, attachment]);
  setAttachSheetOpen(false);
}
  const footerBottomPadding = Math.max(insets.bottom, verticalScale(6)) + verticalScale(8);

  return (
    <View
      style={[styles.wrap, { paddingBottom: footerBottomPadding, backgroundColor: colors.surface }]}
      onLayout={(e) => onHeightChange?.(e.nativeEvent.layout.height)}
    >
      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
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
          style={[styles.modelPill, { backgroundColor: colors.surfaceFloating }]}
          onPress={() => setModelSheetOpen(true)}
        >
          <Text style={[styles.modelPillText, { fontFamily: fontSemibold, color: "rgba(255,255,255,0.75)" }]}>
            {selectedModel?.name ?? "..."}
            {selectedModel ? (
              <Text style={[styles.modelPillText, { fontFamily: fontSemibold, color: colors.accentBlue }]}>
                {` ${selectedModel.generationLabel}`}
              </Text>
            ) : null}
            {thinkingMode ? (
              <Text style={[styles.modelPillText, { fontFamily: fontSemibold, color: "#FFFFFF" }, styles.modelPillGlow]}>
                {` ${t("footer_thinking_suffix")}`}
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
            { backgroundColor: hasText ? colors.accentOrange : colors.surfaceFloating },
          ]}
          onPress={handleSend}
          disabled={!hasText}
        >
          <Feather
            name={hasText ? "arrow-up" : "activity"}
            size={moderateScale(18)}
            color={hasText ? "#fff" : colors.textSecondary}
          />
        </Pressable>
      </View>

      <ModelSelectSheet
        visible={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
        models={models}
        selectedId={modelId ?? ""}
        onSelect={(id) => {
          setModelId(id);
          setModelSheetOpen(false);
        }}
        effort={effort}
        onEffortPress={() => {
          setModelSheetOpen(false);
          setEffortSheetOpen(true);
        }}
      />

      <AttachMenuSheet
        visible={attachSheetOpen}
        onClose={() => setAttachSheetOpen(false)}
        researchEnabled={research}
        onToggleResearch={setResearch}
        webSearchEnabled={webSearch}
        onToggleWebSearch={setWebSearch}
        onCameraPress={handleCameraPress}
      />

      <EffortSelectSheet
        visible={effortSheetOpen}
        onClose={() => setEffortSheetOpen(false)}
        selected={effort}
        onSelect={setEffort}
      />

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

const styles = StyleSheet.create({
  wrap: {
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
    gap: scale(10),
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
  sendBtn: {
    width: moderateScale(34),
    height: moderateScale(34),
    borderRadius: RADIUS_FULL,
    alignItems: "center",
    justifyContent: "center",
  },
});
