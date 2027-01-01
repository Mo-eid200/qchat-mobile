import AsyncStorage from "@react-native-async-storage/async-storage";

// Small on-device preferences that don't live on the account.
const DEFAULT_MODEL = "qchat_default_model";
const RECENT_EMOJI = "qchat_recent_emoji";

export async function getRecentEmoji(): Promise<string[]> {
  try {
    const list = JSON.parse((await AsyncStorage.getItem(RECENT_EMOJI)) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export async function saveRecentEmoji(list: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(RECENT_EMOJI, JSON.stringify(list.slice(0, 24)));
  } catch {}
}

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
