import { apiRequest } from "./client";

// The account's settings document (/api/v1/me/settings) and its memory,
// the same endpoints the website's Settings use.

export type ReplyStyle = "default" | "concise" | "detailed" | "friendly" | "professional" | "teacher";

export type UserSettings = {
  personalization: {
    enabled: boolean;
    call_me: string;
    birthday: string;
    work: string;
    about: string;
    instructions: string;
    style: ReplyStyle;
    traits: string[];
  };
  memory: { enabled: boolean };
  chat: { reply_language: string; send_with_enter: boolean; show_steps: boolean };
  library: { enabled: boolean; kinds: Record<string, boolean> };
};

export type SettingsPatch = { [K in keyof UserSettings]?: Partial<UserSettings[K]> };

export async function getSettings(): Promise<UserSettings> {
  const data = await apiRequest<{ settings: UserSettings }>("/api/v1/me/settings");
  return data.settings;
}

export async function saveSettings(patch: SettingsPatch): Promise<UserSettings> {
  const data = await apiRequest<{ settings: UserSettings }>("/api/v1/me/settings", { method: "PATCH", body: patch });
  return data.settings;
}

/* ── Memory ─────────────────────────────────────────────────────────── */

export type MemoryItem = {
  id: string;
  text: string;
  detail?: string | null;
  created_at?: string | null;
  editable?: boolean;
  important?: boolean;
};

export type MemoryGroups = Record<"about" | "people" | "dates" | "plans" | "notes" | "moments", MemoryItem[]>;

export type MemoryState = { enabled: boolean; groups: MemoryGroups; total: number; scope: "personal" | "workspace" };

export async function getMemory(workspaceId?: string | null): Promise<MemoryState> {
  return apiRequest<MemoryState>("/api/v1/me/memory", { scope: { workspaceId } });
}

export async function forgetMemory(id: string, workspaceId?: string | null): Promise<void> {
  await apiRequest(`/api/v1/me/memory/${encodeURIComponent(id)}`, { method: "DELETE", scope: { workspaceId } });
}

export async function forgetAllMemory(workspaceId?: string | null): Promise<void> {
  await apiRequest("/api/v1/me/memory", { method: "DELETE", scope: { workspaceId } });
}

export async function rememberThis(text: string, workspaceId?: string | null): Promise<void> {
  await apiRequest("/api/v1/me/memory", { method: "POST", body: { text }, scope: { workspaceId } });
}

export type MemorySummary = { text: string; updated_at?: string | null };

export async function getMemorySummary(): Promise<MemorySummary> {
  return apiRequest<MemorySummary>("/api/v1/me/memory/summary");
}

export async function rebuildMemorySummary(): Promise<void> {
  await apiRequest("/api/v1/me/memory/summary/rebuild", { method: "POST" });
}
