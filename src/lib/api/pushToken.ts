import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "./client";

// The phone's Expo push token, registered on the account so in-app
// notifications also arrive as push notifications (POST /api/v1/devices).
const LAST_TOKEN_KEY = "qchat_push_token";

export async function registerPushToken(token: string, pushToken: string): Promise<boolean> {
  try {
    await apiRequest("/api/v1/devices/register", {
      method: "POST",
      token,
      body: { push_token: pushToken, platform: "expo" },
    });
    await AsyncStorage.setItem(LAST_TOKEN_KEY, pushToken).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/** On sign-out: this phone stops receiving the account's notifications. */
export async function unregisterPushToken(token: string): Promise<void> {
  try {
    const pushToken = await AsyncStorage.getItem(LAST_TOKEN_KEY);
    if (!pushToken) return;
    await apiRequest("/api/v1/devices/unregister", {
      method: "POST",
      token,
      body: { push_token: pushToken, platform: "expo" },
      timeoutMs: 5000,
    });
  } catch {
    // signing out never waits on this
  }
}
