import { API_BASE_URL } from "./authApi";
import { readApiError, scopeHeaders } from "./client";

const VOICE_PREFIX = "/api/v1/voice";

// ✅ Same SSE event shapes the web's useVoice.ts consumes from
// POST /voice/chat/meta — see ChatQXT's app/hooks/useVoice.ts for
// the reference implementation this mirrors.
export type VoiceStreamEvent =
  | { type: "user_text"; text: string }
  | { type: "status"; status: { stage: string; detail?: string } }
  | { type: "text_delta"; delta: string }
  // ✅ FIX: was named `url` — the backend's actual field is
  // `audio_url` (see the web's useVoice.ts, evt.audio_url). This
  // mismatch meant the mobile app never had a real URL to play,
  // silently failing to produce any sentence audio at all.
  | { type: "audio_chunk_ready"; audio_url: string }
  | {
      type: "done";
      session_id: string;
      user_request_id: string;
      assistant_request_id: string;
      user_text: string;
      response_text: string;
    }
  | { type: "error"; code?: string; message?: string; status?: { stage: string; detail?: string } };

export type VoiceStreamParams = {
  token: string;
  sessionId: string;
  model: string;
  audioUri: string;
  spaceType: string;
  workspaceId?: string | null;
  onEvent: (event: VoiceStreamEvent) => void;
  onDone: () => void;
  onError: (message: string, code?: string) => void;
};

export type VoiceStreamHandle = { abort: () => void };

// ✅ XMLHttpRequest (matches chatStream.ts's pattern exactly, same
// RN-compatibility reasoning) — but with a multipart/form-data body
// (the audio file) instead of JSON, and event parsing for the
// richer voice-turn event set instead of just delta.content. This
// is the ONLY voice request now — replaces the old two-request
// (meta then separate /voice/chat for audio) flow entirely, and
// gets sentence audio streamed inline via audio_chunk_ready exactly
// like the web app, instead of waiting for the whole reply.
export function streamVoiceChat(params: VoiceStreamParams): VoiceStreamHandle {
  const { token, sessionId, model, audioUri, spaceType, workspaceId, onEvent, onDone, onError } = params;

  const xhr = new XMLHttpRequest();
  let processedLength = 0;
  let buffer = "";
  let aborted = false;

  xhr.open("POST", `${API_BASE_URL}${VOICE_PREFIX}/chat/meta`);
  const isWorkspace = spaceType === "workspace" && !!workspaceId;
  Object.entries(scopeHeaders(token, { workspaceId: isWorkspace ? workspaceId : null })).forEach(([k, v]) =>
    xhr.setRequestHeader(k, v)
  );
  xhr.timeout = 180000;

  function processBuffer() {
    let boundary: number;
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);

      if (!chunk.startsWith("data:")) continue;
      const data = chunk.replace("data:", "").trim();
      if (!data) continue;

      try {
        const evt = JSON.parse(data) as VoiceStreamEvent;
        onEvent(evt);
      } catch {
        // skip malformed chunk
      }
    }
  }

  xhr.onprogress = () => {
    if (aborted) return;
    const newText = xhr.responseText.slice(processedLength);
    processedLength = xhr.responseText.length;
    buffer += newText;
    processBuffer();
  };

  xhr.onload = () => {
    if (aborted) return;
    if (xhr.status < 200 || xhr.status >= 300) {
      const err = readApiError(xhr.responseText || "", xhr.status);
      const message =
        xhr.status === 422 ? "I couldn't hear that clearly. Try again a little closer to the mic."
        : /too small/i.test(err.message) ? "That was too short. Hold the mic a moment longer."
        : err.message;
      const code = err.code || undefined;
      onError(message, code);
      return;
    }
    processBuffer();
    onDone();
  };

  xhr.onerror = () => {
    if (!aborted) onError("No connection. Check your internet and try again.");
  };
  xhr.ontimeout = () => {
    if (!aborted) onError("The voice reply took too long. Please try again.");
  };

  const formData = new FormData();
  // @ts-expect-error React Native's FormData accepts this shape for
  // file uploads (uri/name/type), unlike web FormData's File/Blob.
  formData.append("file", { uri: audioUri, name: "voice.m4a", type: "audio/m4a" });
  formData.append("model", model);
  formData.append("session_id", sessionId);

  xhr.send(formData);

  return {
    abort: () => {
      aborted = true;
      xhr.abort();
    },
  };
}
