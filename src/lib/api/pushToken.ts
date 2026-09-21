import { API_BASE_URL } from "./authApi";

// 🔧 TODO: مفيش endpoint حقيقي لتسجيل الـ Push Token في الباك إند
// لحد دلوقتي (اتأكدنا من الكود مباشرة). المسار هنا تخميني -- لازم
// يتظبط بمجرد ما الـ endpoint الحقيقي يتجهّز من ناحية الباك إند.
export async function registerPushToken(token: string, pushToken: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/devices/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ push_token: pushToken, platform: "expo" }),
    });
    if (!response.ok) {
      console.log("[push] backend registration endpoint not ready yet (expected for now)");
    }
    return response.ok;
  } catch (error) {
    console.log("[push] backend registration skipped -- endpoint not implemented yet", error);
    return false;
  }
}
