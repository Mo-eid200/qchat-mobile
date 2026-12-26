import { LIMIT_CODES } from "../lib/api/client";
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
import { Linking } from "react-native";
import { streamVoiceChat, type VoiceStreamEvent } from "../lib/api/voiceChatStream";

// Speech, not music: mono 16 kHz AAC at 32 kbps. About 4x smaller than
// HIGH_QUALITY (stereo 44.1 kHz, 128 kbps), so the voice message uploads much
// faster, and it is what the speech model hears anyway.
const SPEECH_RECORDING = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  isMeteringEnabled: true,
  web: { mimeType: "audio/webm", bitsPerSecond: 32000 },
};

// ✅ Rebuilt to match the web's useVoice.ts pipeline exactly — a
// SINGLE streaming request to /voice/chat/meta (via streamVoiceChat's
// XMLHttpRequest-based SSE reader, matching chatStream.ts's RN-safe
// pattern) instead of the old two-request flow (meta, then a
// separate /voice/chat call for TTS audio). Sentence audio now plays
// as soon as each audio_chunk_ready event arrives — same
// play-while-still-generating behavior as the web app — rather than
// waiting for the whole reply before any audio starts.
export type VoiceTurn = {
  id: string;
  user?: string;
  reply?: string;
  streaming: boolean;
  /** the turn didn't go through: take its "…" bubble away */
  remove?: boolean;
  /** a limit or failure to show in the chat, the same way typed messages do */
  problem?: { message: string; limit: boolean };
};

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
  /** called as the turn unfolds: the words heard, then the reply as it's written */
  onMessages: (turn: VoiceTurn) => void;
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
  const audioRecorder = useAudioRecorder(SPEECH_RECORDING);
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
    let moved = false;
    let guard: ReturnType<typeof setTimeout> | null = null;
    const player = (() => {
      try {
        return createAudioPlayer(next);
      } catch {
        return null;
      }
    })();
    // go on to the next sentence once: when this one ends, fails, or never starts
    const advance = () => {
      if (moved) return;
      moved = true;
      if (guard) clearTimeout(guard);
      try {
        player?.remove();
      } catch {}
      if (currentPlayerRef.current === player) currentPlayerRef.current = null;
      isPlayingQueueRef.current = false;
      playNextInQueue();
    };
    if (!player) return advance();
    currentPlayerRef.current = player;
    guard = setTimeout(advance, 15000); // a clip that never loads doesn't stall the rest
    player.addListener("playbackStatusUpdate", (status: any) => {
      if (status?.isLoaded && status?.duration > 0 && guard) {
        clearTimeout(guard);
        guard = setTimeout(advance, (status.duration + 2) * 1000);
      }
      if (status?.didJustFinish || status?.playbackState === "failed" || status?.error) advance();
    });
    try {
      player.play();
    } catch {
      advance();
    }
  }, []);

  async function startRecording() {
    setError(null);
    const status = await AudioModule.requestRecordingPermissionsAsync();
    if (!status.granted) {
      // asked before and refused for good: the phone won't show the prompt
      // again, so take the person to the app's settings to allow it there
      if (status.canAskAgain === false) {
        setError("Allow the microphone for QChat in Settings to use voice.");
        Linking.openSettings().catch(() => {});
      } else {
        setError("Microphone permission denied.");
      }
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
    // the chat opens right away, like a typed message: a "…" bubble that
    // becomes the words heard
    const turnId = `voice-${Date.now()}`;
    onMessages({ id: turnId, user: "…", streaming: true });
    setVoiceStage(null);
    setVoiceDetail(undefined);
    audioQueueRef.current = [];
    isPlayingQueueRef.current = false;

    try {
      const token = await getStoredToken();
      if (!token) {
        onMessages({ id: turnId, streaming: false, remove: true });
        setError("You need to sign in again.");
        setIsProcessing(false);
        return;
      }

      const sessionId = await ensureSession(token);
      if (!sessionId) {
        onMessages({ id: turnId, streaming: false, remove: true });
        setError("Couldn't start a session. Please try again.");
        setIsProcessing(false);
        return;
      }

      let responseText = "";
      let userText = "";
      let heard = false;

      await new Promise<void>((resolve) => {
        streamRef.current = streamVoiceChat({
          token,
          sessionId,
          model: modelId,
          audioUri: uri,
          spaceType: activeSpaceType,
          workspaceId: activeWorkspaceId,
          onEvent: (evt: VoiceStreamEvent) => {
            // status lines can come on any event, like the website reads them
            const st = (evt as any)?.status;
            if (st?.stage) {
              setVoiceStage(st.stage);
              setVoiceDetail(st.detail);
            }
            if (evt.type === "user_text") {
              userText = evt.text || "";
              heard = true;
              onMessages({ id: turnId, user: userText, streaming: true });
            } else if (evt.type === "text_delta") {
              responseText += evt.delta || "";
              onMessages({ id: turnId, user: userText || undefined, reply: responseText, streaming: true });
            } else if (evt.type === "audio_chunk_ready") {
              if (evt.audio_url) {
                audioQueueRef.current.push(evt.audio_url);
                playNextInQueue();
              }
            } else if (evt.type === "done") {
              onMessages({
                id: turnId,
                user: evt.user_text || userText || undefined,
                reply: evt.response_text || responseText,
                streaming: false,
              });
            } else if (evt.type === "error") {
              // an error after the stream started (speech not clear, a limit…)
              const code = evt.code || "";
              const limit = LIMIT_CODES.has(code);
              if (limit) onQuotaExceeded?.();
              onMessages({
                id: turnId,
                streaming: false,
                problem: { message: evt.message || "The voice reply didn't finish. Please try again.", limit },
              });
            }
          },
          onDone: () => {
            setIsProcessing(false);
            if (!heard && !responseText) onMessages({ id: turnId, streaming: false, remove: true });
            // the stream ended without a "done": keep what was written
            if (responseText) onMessages({ id: turnId, user: userText || undefined, reply: responseText, streaming: false });
            resolve();
          },
          onError: (message, code) => {
            setIsProcessing(false);
            const limit = LIMIT_CODES.has(code || "");
            if (limit) onQuotaExceeded?.();
            // nothing was heard: the "…" bubble goes; the reason shows in the chat
            if (!heard) onMessages({ id: turnId, streaming: false, remove: true });
            onMessages({ id: turnId, streaming: false, problem: { message, limit } });
            resolve();
          },
        });
      });
    } catch {
      onMessages({ id: turnId, streaming: false, remove: true });
      setError("The voice message didn't go through. Please try again.");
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
