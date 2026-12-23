import {
  AudioModule,
  createAudioPlayer,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useCallback, useRef, useState } from "react";
import { getStoredToken } from "../lib/api/authStorage";
import { streamVoiceChat, type VoiceStreamEvent } from "../lib/api/voiceChatStream";

// ✅ Rebuilt to match the web's useVoice.ts pipeline exactly — a
// SINGLE streaming request to /voice/chat/meta (via streamVoiceChat's
// XMLHttpRequest-based SSE reader, matching chatStream.ts's RN-safe
// pattern) instead of the old two-request flow (meta, then a
// separate /voice/chat call for TTS audio). Sentence audio now plays
// as soon as each audio_chunk_ready event arrives — same
// play-while-still-generating behavior as the web app — rather than
// waiting for the whole reply before any audio starts.
export function useVoiceChat({
  ensureSession,
  modelId,
  activeSpaceType,
  activeWorkspaceId,
  onMessages,
  onQuotaExceeded,
}: {
  ensureSession: (token: string) => Promise<string | null>;
  modelId: string | null;
  activeSpaceType: string;
  activeWorkspaceId?: string | null;
  onMessages: (userText: string, assistantText: string) => void;
  // ✅ Same WALLET_EXHAUSTED/FREE_LIMIT_REACHED handling the web's
  // ChatFooter/QXTChatClient use — lets the caller post the upgrade
  // bubble and open the upgrade/add-ons modal, instead of only
  // surfacing a plain error string.
  onQuotaExceeded?: () => void;
}) {
  // ✅ isMeteringEnabled turns on live volume-level reporting —
  // without it, recorderState.metering stays undefined and there's
  // no way to drive a live pulsing ring the way the web's
  // AnalyserNode-based level does.
  const audioRecorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  // ✅ Short poll interval (default is 500ms, too coarse for a smooth
  // pulse) — 80ms is a reasonable middle ground between responsiveness
  // and battery/CPU overhead on a mobile device.
  const recorderState = useAudioRecorderState(audioRecorder, 80);
  // ✅ metering is in dBFS, roughly -160 (silence) to 0 (max) — this
  // normalizes it to a 0..1 range the orb's ring scale can use
  // directly, matching the web's 0..1 level from analyser data.
  const micLevel = recorderState.metering != null
    ? Math.max(0, Math.min(1, (recorderState.metering + 60) / 60))
    : 0;
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceStage, setVoiceStage] = useState<string | null>(null);
  const [voiceDetail, setVoiceDetail] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<ReturnType<typeof streamVoiceChat> | null>(null);
  // ✅ Sentence-audio queue — plays clips back to back as they
  // arrive, same as the web's playNextInQueue().
  const audioQueueRef = useRef<string[]>([]);
  const isPlayingQueueRef = useRef(false);
  const currentPlayerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);

  const playNextInQueue = useCallback(() => {
    if (isPlayingQueueRef.current) return;
    const next = audioQueueRef.current.shift();
    if (!next) {
      setIsSpeaking(false);
      return;
    }
    isPlayingQueueRef.current = true;
    setIsSpeaking(true);
    try {
      const player = createAudioPlayer(next);
      currentPlayerRef.current = player;
      player.addListener("playbackStatusUpdate", (status: any) => {
        if (status?.didJustFinish) {
          try {
            player.remove();
          } catch {}
          if (currentPlayerRef.current === player) currentPlayerRef.current = null;
          isPlayingQueueRef.current = false;
          playNextInQueue();
        }
      });
      player.play();
    } catch {
      isPlayingQueueRef.current = false;
      playNextInQueue();
    }
  }, []);

  async function startRecording() {
    setError(null);
    const status = await AudioModule.requestRecordingPermissionsAsync();
    if (!status.granted) {
      setError("Microphone permission denied.");
      return;
    }
    // ✅ FIX: without explicitly enabling recording mode first, the
    // mic never actually activates on some devices (especially iOS)
    // even after permission is granted — recordings come out silent
    // or the recorder never truly starts.
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await audioRecorder.prepareToRecordAsync();
    audioRecorder.record();
    setIsRecording(true);
  }

  async function stopRecordingAndSend() {
    setIsRecording(false);
    await audioRecorder.stop();
    // back to playback mode: with recording still on, iOS plays the reply
    // through the quiet call earpiece (or not at all)
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    const uri = audioRecorder.uri;
    if (!uri) return;
    if (!modelId) {
      setError("Choose a model first.");
      return;
    }

    setIsProcessing(true);
    setVoiceStage(null);
    setVoiceDetail(undefined);
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;

    try {
      const token = await getStoredToken();
      if (!token) {
        setError("You need to sign in again.");
        setIsProcessing(false);
        return;
      }

      const sessionId = await ensureSession(token);
      if (!sessionId) {
        setError("Couldn't start a session. Please try again.");
        setIsProcessing(false);
        return;
      }

      let responseText = "";
      let userTextSent = false;

      await new Promise<void>((resolve) => {
        streamRef.current = streamVoiceChat({
          token,
          sessionId,
          model: modelId,
          audioUri: uri,
          spaceType: activeSpaceType,
          workspaceId: activeWorkspaceId,
          onEvent: (evt: VoiceStreamEvent) => {
            if (evt.type === "status") {
              setVoiceStage(evt.status.stage);
              setVoiceDetail(evt.status.detail);
            } else if (evt.type === "text_delta") {
              responseText += evt.delta;
            } else if (evt.type === "audio_chunk_ready") {
              audioQueueRef.current.push(evt.audio_url);
              playNextInQueue();
            } else if (evt.type === "done") {
              if (!userTextSent) {
                userTextSent = true;
                onMessages(evt.user_text, evt.response_text || responseText);
              }
            } else if (evt.type === "error") {
              // an error after the stream started (speech not clear, a limit…)
              const code = evt.code || "";
              if (["WALLET_EXHAUSTED", "FREE_LIMIT_REACHED", "UPGRADE_REQUIRED"].includes(code)) onQuotaExceeded?.();
              else setError(evt.message || "The voice reply didn't finish. Please try again.");
            }
          },
          onDone: () => {
            setIsProcessing(false);
            resolve();
          },
          onError: (message, code) => {
            setIsProcessing(false);
            if (code === "WALLET_EXHAUSTED" || code === "FREE_LIMIT_REACHED" || code === "UPGRADE_REQUIRED") {
              onQuotaExceeded?.();
            } else {
              setError(message);
            }
            resolve();
          },
        });
      });
    } finally {
      setIsProcessing(false);
    }
  }

  function cancelRecording() {
    setIsRecording(false);
    audioRecorder
      .stop()
      .catch(() => {})
      .finally(() => setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {}));
  }

  function stopSpeaking() {
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;
    // stop the clip that's playing now, not just the ones still queued
    const p = currentPlayerRef.current;
    currentPlayerRef.current = null;
    if (p) {
      try {
        p.pause();
        p.remove();
      } catch {}
    }
    setIsSpeaking(false);
  }

  function interrupt() {
    streamRef.current?.abort();
    setIsProcessing(false);
    stopSpeaking();
  }

  // ✅ Kept for ChatFooterBar's existing single-button call site —
  // toggles record start/stop exactly like the web's mic button.
  function toggleRecording() {
    if (isRecording) {
      stopRecordingAndSend();
    } else {
      startRecording();
    }
  }

  return {
    isRecording,
    isProcessing,
    isSpeaking,
    voiceStage,
    voiceDetail,
    micLevel,
    error,
    toggleRecording,
    startRecording,
    stopRecordingAndSend,
    cancelRecording,
    stopSpeaking,
    interrupt,
  };
}
