import AsyncStorage from "@react-native-async-storage/async-storage";

// Small on-device preferences that don't live on the account.
const DEFAULT_MODEL = "qchat_default_model";

export async function getDefaultModel(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(DEFAULT_MODEL);
  } catch {
    return null;
  }
}

export async function saveDefaultModel(id: string): Promise<void> {
  try {
    await AsyncStorage.setItem(DEFAULT_MODEL, id);
  } catch {}
}
