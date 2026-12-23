import { API_BASE_URL } from "./authApi";
import { ApiError, readApiError, scopeHeaders } from "./client";

// =====================================================================
// The chat stream (POST /api/v1/chat/completions, stream: true), read the
// same way the website reads it: text deltas, live status lines ("Searching
// the web…"), media and cards in `payload`, and errors that arrive inside
// the stream as well as before it. XMLHttpRequest because incremental
// reading of a fetch body isn't reliable in React Native.
// =====================================================================

export type StreamAttachmentPayload = {
  images?: string[];
  videos?: string[];
  documents?: { url: string; name?: string; mimeType?: string; size?: number }[];
};

export type StreamMessage = {
  role: "user" | "assistant" | "system";
  content: string;
  payload?: StreamAttachmentPayload;
};

export type StreamStatus = { stage?: string; detail?: string };

export type ChatStreamParams = {
  token: string;
  sessionId: string;
  model: string;
  messages: StreamMessage[];
  workspaceId?: string | null;
  agentId?: string | null;
  onDelta: (deltaText: string) => void;
  /** a live status line while Quark works (thinking, searching, using a tool…) */
  onStatus?: (status: StreamStatus) => void;
  /** media or cards attached to the reply (images, videos, documents, tool cards) */
  onPayload?: (payload: Record<string, any>) => void;
  onDone: () => void;
  onError: (error: ApiError) => void;
};

export type ChatStreamHandle = { abort: () => void };

export function streamChatCompletion(params: ChatStreamParams): ChatStreamHandle {
  const { token, sessionId, model, messages, workspaceId, agentId, onDelta, onStatus, onPayload, onDone, onError } =
    params;

  const xhr = new XMLHttpRequest();
  let processedLength = 0;
  let buffer = "";
  let finished = false;
  let aborted = false;

  function fail(err: ApiError) {
    if (finished) return;
    finished = true;
    onError(err);
  }

  xhr.open("POST", `${API_BASE_URL}/api/v1/chat/completions`);
  xhr.setRequestHeader("Content-Type", "application/json");
  Object.entries(scopeHeaders(token, { workspaceId, agentId })).forEach(([k, v]) => xhr.setRequestHeader(k, v));

  function handleEvent(data: string) {
    if (!data || data === "[DONE]") return;
    let json: any;
    try {
      json = JSON.parse(data);
    } catch {
      return; // a partial or non-JSON line
    }

    // an error inside the stream ({"type":"streaming_error","error":...})
    if (json?.type === "streaming_error" || (json?.error && !json?.choices)) {
      const raw = typeof json.error === "string" ? json.error : JSON.stringify({ error: json.error });
      fail(readApiError(raw, Number(json.status_code) || 0));
      return;
    }

    const delta = json?.choices?.[0]?.delta ?? {};

    const status = delta?.status;
    if (status && (status.stage || status.detail)) {
      onStatus?.({ stage: status.stage, detail: status.detail });
    }

    const payload = delta?.payload ?? json?.payload;
    if (payload && typeof payload === "object" && Object.keys(payload).length) {
      onPayload?.(payload);
    }

    if (typeof delta?.content === "string" && delta.content) onDelta(delta.content);
  }

  function processBuffer(flush = false) {
    let boundary: number;
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      chunk
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .forEach((l) => handleEvent(l.slice(5).trim()));
      if (finished) return;
    }
    if (flush && buffer.trim().startsWith("data:")) {
      handleEvent(buffer.trim().slice(5).trim());
      buffer = "";
    }
  }

  xhr.onprogress = () => {
    if (xhr.status && (xhr.status < 200 || xhr.status >= 300)) return; // read the error body on load
    const newText = xhr.responseText.slice(processedLength);
    processedLength = xhr.responseText.length;
    buffer += newText;
    processBuffer();
  };

  xhr.onload = () => {
    if (xhr.status < 200 || xhr.status >= 300) {
      fail(readApiError(xhr.responseText || "", xhr.status));
      return;
    }
    buffer += xhr.responseText.slice(processedLength);
    processedLength = xhr.responseText.length;
    processBuffer(true);
    if (!finished) {
      finished = true;
      onDone();
    }
  };

  xhr.onerror = () => {
    if (!aborted) fail(new ApiError("No connection. Check your internet and try again.", 0, "NETWORK"));
  };
  xhr.ontimeout = () => fail(new ApiError("The reply took too long. Please try again.", 0, "TIMEOUT"));

  xhr.send(
    JSON.stringify({
      model,
      session_id: sessionId,
      messages: messages.slice(-20),
      stream: true,
    })
  );

  return {
    abort: () => {
      aborted = true;
      finished = true;
      xhr.abort();
    },
  };
}
