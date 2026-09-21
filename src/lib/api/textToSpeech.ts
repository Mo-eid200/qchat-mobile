import { API_BASE_URL } from "./authApi";

// 🔧 بيستخدم /api/v1/voice/tts الجديد -- صوت الذكاء الاصطناعي
// الحقيقي (مش صوت التليفون المحلي)، لأي نص جاهز (زي رد مكتوب في
// الشات). بيرجّع مسار ملف صوتي محلي جاهز للتشغيل.
export async function fetchTextToSpeech(token: string, text: string, language: string): Promise<string | null> {
  try {
    const formData = new FormData();
    formData.append("text", text);
    formData.append("language", language);

    const response = await fetch(`${API_BASE_URL}/api/v1/voice/tts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (!response.ok) return null;

    const blob = await response.blob();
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

    const file = new File(Paths.cache, `tts-${Date.now()}.mp3`);
    if (file.exists) file.delete();
    file.create();
    file.write(base64, { encoding: "base64" });
    return file.uri;
  } catch (error) {
    console.error("[fetchTextToSpeech]", error);
    return null;
  }
}
