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

    const blob = await response.blob();
    return await blobToLocalFile(blob);
  } catch (error) {
    console.error("[fetchVoiceAudio]", error);
    return null;
  }
}

async function blobToLocalFile(blob: Blob): Promise<string> {
  const { File, Paths } = await import("expo-file-system");
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  const file = new File(Paths.cache, `voice-reply-${Date.now()}.mp3`);
  if (file.exists) file.delete();
  file.create();
  file.write(base64, { encoding: "base64" });
  return file.uri;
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
