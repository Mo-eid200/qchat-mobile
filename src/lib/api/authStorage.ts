import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "qxt_access_token";

// =====================================================================
// 🔐 Secure token storage -- expo-secure-store uses the OS-level
// encrypted keychain (iOS Keychain / Android Keystore), the mobile
// equivalent of the web's localStorage-based getStoredToken/
// setStoredToken, but actually more secure than localStorage was.
// =====================================================================

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // ignore -- matches the web's silent-fail pattern for storage errors
  }
}

export async function removeStoredToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore
  }
}