import { fetch as expoFetch } from "expo/fetch";
import { API_BASE_URL } from "./authApi";
import { ApiError, readApiError, scopeHeaders } from "./client";

// =====================================================================
// The chat stream (POST /api/v1/chat/completions, stream: true), read the
// same way the website reads it: text deltas, live status lines ("Searching
// the web…"), media and cards in `payload`, and errors that arrive inside
// the stream as well as before it. Read with expo/fetch, which streams the
// response body natively.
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

export type StreamStatus = { stage?: string; detail?: string; step?: import("../../types/chat").ChatStep };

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
  /** the chat was deleted: make a new one and return its id, to resend there */
  onSessionGone?: () => Promise<string | null>;
  /** earlier chats to remember in this one (kept on the chat by the server) */
  linkedSessionIds?: string[];
};

export type ChatStreamHandle = { abort: () => void };

/** content arrives as a string, or as parts: [{type:"text", text:"…"}] */
function textOf(content: any): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((p: any) => (typeof p === "string" ? p : typeof p?.text === "string" ? p.text : "")).join("");
  }
  return "";
}

export function streamChatCompletion(params: ChatStreamParams): ChatStreamHandle {
  const { token, model, messages, workspaceId, agentId, onDelta, onStatus, onPayload, onDone, onError, onSessionGone, linkedSessionIds } =
    params;
  let sessionId = params.sessionId;

  const controller = new AbortController();
  let buffer = "";
  let finished = false;
  let aborted = false;
  let sawEvent = false;

  function fail(err: ApiError) {
    if (finished) return;
    finished = true;
    onError(err);
  }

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
    if (status && (status.stage || status.detail || status.step)) onStatus?.({ stage: status.stage, detail: status.detail, step: status.step?.id ? status.step : undefined });

    const payload = delta?.payload ?? json?.payload;
    if (payload && typeof payload === "object" && Object.keys(payload).length) onPayload?.(payload);

    const text = textOf(delta?.content);
    if (text) onDelta(text);
  }

  /** A whole reply that came back as plain JSON instead of a stream
   *  (some models and tools answer that way even when asked to stream). */
  function handleWhole(raw: string): boolean {
    let json: any;
    try {
      json = JSON.parse(raw);
    } catch {
      return false;
    }
    if (json?.error || json?.detail) {
      fail(readApiError(raw, Number(json.status_code) || 0));
      return true;
    }
    const msg = json?.choices?.[0]?.message;
    const payload = { ...(msg?.payload ?? {}), ...(json?.payload ?? {}) };
    if (Array.isArray(json?.images) && json.images.length) payload.images = [...(payload.images ?? []), ...json.images];
    if (Array.isArray(json?.videos) && json.videos.length) payload.videos = [...(payload.videos ?? []), ...json.videos];
    if (Object.keys(payload).length) onPayload?.(payload);
    const text = textOf(json?.content) || textOf(msg?.content);
    if (text) onDelta(text);
    return true;
  }

  /** Server-Sent Events: events end with a blank line; each "data:" line carries JSON. */
  function processBuffer(flush = false) {
    buffer = buffer.replace(/\r\n/g, "\n");
    let boundary: number;
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      for (const line of chunk.split("\n")) {
        if (line.startsWith("data:")) {
          sawEvent = true;
          handleEvent(line.slice(5).trim());
        }
        if (finished) return;
      }
    }
    if (flush) {
      const rest = buffer.trim();
      buffer = "";
      if (!sawEvent && rest && !rest.startsWith("data:")) {
        handleWhole(rest);
        return;
      }
      for (const line of rest.split("\n")) if (line.startsWith("data:")) handleEvent(line.slice(5).trim());
    }
  }

  (async () => {
    try {
      // expo/fetch streams the body on Android and iOS: each chunk is read as
      // it arrives, so the reply appears word by word.
      const send = (sid: string) =>
        expoFetch(`${API_BASE_URL}/api/v1/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream, application/json",
            ...scopeHeaders(token, { workspaceId, agentId }),
          },
          // the chat's history lives on the server: send only the newest
          // message (the server keeps it as the source of truth)
          body: JSON.stringify({
            model,
            session_id: sid,
            messages: messages.slice(-1),
            stream: true,
            ...(linkedSessionIds?.length ? { linked_session_ids: linkedSessionIds } : {}),
          }),
          signal: controller.signal,
        });

      let res = await send(sessionId);

      if ([403, 404, 410].includes(res.status) && onSessionGone) {
        const body = await res.text().catch(() => "");
        if (/session (deleted|not found|access denied|does not belong|kind does not match)|agent session is not allowed/i.test(body)) {
          const fresh = await onSessionGone();
          if (fresh) {
            sessionId = fresh;
            res = await send(fresh);
          }
        } else {
          fail(readApiError(body, res.status));
          return;
        }
      }

      if (!res.ok) {
        fail(readApiError(await res.text().catch(() => ""), res.status));
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        // no streaming body on this platform: read it whole
        buffer += await res.text();
        processBuffer(true);
      } else {
        const decoder = new TextDecoder();
        while (!finished) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          processBuffer();
        }
        buffer += decoder.decode();
        processBuffer(true);
        if (finished) reader.cancel().catch(() => {});
      }

      if (!finished) {
        finished = true;
        onDone();
      }
    } catch (e: any) {
      if (aborted) return;
      fail(new ApiError("No connection. Check your internet and try again.", 0, "NETWORK"));
    }
  })();

  return {
    abort: () => {
      aborted = true;
      finished = true;
      controller.abort();
    },
  };
}
