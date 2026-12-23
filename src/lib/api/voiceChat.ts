import { API_BASE_URL } from "./authApi";

const VOICE_PREFIX = "/api/v1/voice";

export type VoiceMeta = {
  sessionId: string;
  userRequestId: string;
  assistantRequestId: string;
  userText: string;
  responseText: string;
};

// 🔧 shape { uri, name, type } القديمة مش متوافقة مع نظام الشبكة
// الجديد (صارم زي المتصفح، محتاج Blob/File حقيقي). الكلاس File
// الجديد في expo-file-system بيطبّق Blob فعليًا، فبنستخدمه بدل كده.
async function fileFromUri(uri: string, name: string): Promise<any> {
  const { File } = await import("expo-file-system");
  return new File(uri);
}

export async function fetchVoiceMeta(
  token: string,
  sessionId: string,
  modelId: string,
  audioUri: string,
  mimeType: string
): Promise<VoiceMeta | null> {
  try {
    const file = await fileFromUri(audioUri, "voice.m4a");
    const formData = new FormData();
    formData.append("file", file, "voice.m4a");
    formData.append("model", modelId);
    formData.append("session_id", sessionId);

    const response = await fetch(`${API_BASE_URL}${VOICE_PREFIX}/chat/meta`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (!data?.user_text || !data?.response_text) return null;

    return {
      sessionId: data.session_id,
      userRequestId: data.user_request_id,
      assistantRequestId: data.assistant_request_id,
      userText: data.user_text,
      responseText: data.response_text,
    };
  } catch (error) {
    console.error("[fetchVoiceMeta]", error);
    return null;
  }
}

export async function fetchVoiceAudio(
  token: string,
  meta: VoiceMeta,
  modelId: string,
  audioUri: string,
  mimeType: string
): Promise<string | null> {
  try {
    const file = await fileFromUri(audioUri, "voice.m4a");
    const formData = new FormData();
    formData.append("file", file, "voice.m4a");
    formData.append("model", modelId);
    formData.append("session_id", meta.sessionId);
    formData.append("user_text", meta.userText);
    formData.append("response_text", meta.responseText);
    formData.append("user_request_id", meta.userRequestId);
    formData.append("assistant_request_id", meta.assistantRequestId);

    const response = await fetch(`${API_BASE_URL}${VOICE_PREFIX}/chat`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!response.ok) return null;

    return await responseToLocalFile(response);
  } catch (error) {
    console.error("[fetchVoiceAudio]", error);
    return null;
  }
}

// ✅ FIX: base64-encodes the ArrayBuffer manually instead of going
// through response.blob() + FileReader.readAsDataURL() — React
// Native's Blob polyfill copies the whole response into its native
// blob store and re-reads it back through base64 encoding (the
// perf warning this was raised to fix), doing that work TWICE
// (once implicitly inside blob(), once again in readAsDataURL()).
// response.arrayBuffer() skips the Blob step entirely; the manual
// chunk-by-chunk btoa() loop below avoids the classic
// call-stack-overflow that String.fromCharCode(...bigArray) hits on
// large audio files.
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function responseToLocalFile(response: Response): Promise<string> {
  const { File, Paths } = await import("expo-file-system");
  const buffer = await response.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);

  const file = new File(Paths.cache, `voice-reply-${Date.now()}.mp3`);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: "base64" });
  return file.uri;
}

// ✅ Persistent per-message TTS cache — keyed by messageId, so the
// same assistant bubble's audio is fetched from the backend ONLY
// once ever (not once per app session, not once per press). Uses
// Paths.document (survives app restarts, unlike Paths.cache which
// the OS can purge) rather than a timestamped throwaway filename.
async function getCachedTTSPath(messageId: string): Promise<string | null> {
  const { File, Paths } = await import("expo-file-system");
  const file = new File(Paths.document, "tts-cache", `${messageId}.mp3`);
  return file.exists ? file.uri : null;
}

async function saveTTSToCache(messageId: string, response: Response): Promise<string> {
  const { File, Paths } = await import("expo-file-system");
  const buffer = await response.arrayBuffer();
  const base64 = arrayBufferToBase64(buffer);

  const { Directory } = await import("expo-file-system");
  const dir = new Directory(Paths.document, "tts-cache");
  if (!dir.exists) dir.create({ intermediates: true });

  const file = new File(Paths.document, "tts-cache", `${messageId}.mp3`);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: "base64" });
  return file.uri;
}

// ✅ Standalone TTS for reading an already-existing chat message
// aloud (the 🔊 button on any assistant bubble) — calls POST
// /voice/tts, the backend's real TTS pipeline (same billing/quality
// as the voice pipeline), instead of the device's built-in
// expo-speech engine. messageId enables the persistent cache above
// — pass the chat message's own stable id so repeat presses (and
// even app restarts) reuse the same audio file instead of re-fetching.
export async function fetchMessageTTS(
  token: string,
  text: string,
  language?: string,
  messageId?: string,
  activeSpaceType?: string,
  activeWorkspaceId?: string | null
): Promise<string | null> {
  try {
    if (messageId) {
      const cached = await getCachedTTSPath(messageId);
      if (cached) return cached;
    }

    const formData = new FormData();
    formData.append("text", text);
    if (language) formData.append("language", language);

    // ✅ FIX: same root cause as voiceChatStream.ts's original bug —
    // without X-Space-Type/X-Workspace-ID, the backend billed this
    // against the PERSONAL wallet regardless of which workspace the
    // user was actually standing in, causing a 402 even with a
    // healthy workspace balance.
    const isWorkspace = activeSpaceType === "workspace" && !!activeWorkspaceId;
    const response = await fetch(`${API_BASE_URL}${VOICE_PREFIX}/tts`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Space-Type": isWorkspace ? "workspace" : "user",
        "X-Scope-Type": isWorkspace ? "workspace" : "user",
        ...(isWorkspace ? { "X-Workspace-ID": activeWorkspaceId as string } : {}),
      },
      body: formData,
    });

    if (!response.ok) return null;

    if (messageId) return await saveTTSToCache(messageId, response);
    return await responseToLocalFile(response);
  } catch (error) {
    console.error("[fetchMessageTTS]", error);
    return null;
  }
}

export async function interruptVoiceSession(token: string, sessionId: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}${VOICE_PREFIX}/interrupt/${sessionId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (error) {
    console.error("[interruptVoiceSession]", error);
  }
}
