import { apiRequest } from "./client";

// Account, security and data settings: the same endpoints the website's
// Settings use (profile, password, two-step verification, signed-in devices,
// model improvement, library and chats housekeeping).

export async function saveDisplayName(display_name: string): Promise<string> {
  const data = await apiRequest<{ display_name: string }>("/api/v1/me/profile", { method: "PATCH", body: { display_name } });
  return data.display_name;
}

/* ── password ─────────────────────────────────────────────────────── */

export async function passwordStatus(): Promise<{ has_password: boolean }> {
  return apiRequest("/api/v1/auth/password/status");
}

export async function changePassword(current_password: string | null, new_password: string): Promise<void> {
  await apiRequest("/api/v1/auth/password/change", { method: "POST", body: { current_password, new_password } });
}

/* ── two-step verification ────────────────────────────────────────── */

export async function mfaStatus(): Promise<{ enabled: boolean }> {
  return apiRequest("/api/v1/auth/mfa/status");
}

export async function mfaSetup(): Promise<{ secret: string; otpauth_uri: string }> {
  return apiRequest("/api/v1/auth/mfa/setup", { method: "POST", body: {} });
}

export async function mfaConfirm(code: string): Promise<{ enabled: boolean; backup_codes: string[] }> {
  return apiRequest("/api/v1/auth/mfa/verify-setup", { method: "POST", body: { code } });
}

export async function mfaDisable(body: { password?: string; code?: string }): Promise<void> {
  await apiRequest("/api/v1/auth/mfa/disable", { method: "POST", body });
}

/* ── signed-in devices ────────────────────────────────────────────── */

export type DeviceSession = {
  id: string;
  ip_address?: string | null;
  device_type?: string | null;
  browser?: string | null;
  os?: string | null;
  created_at: string;
  last_seen_at?: string | null;
  is_current: boolean;
};

export async function listDevices(): Promise<DeviceSession[]> {
  const data = await apiRequest<any>("/api/v1/auth/sessions");
  return Array.isArray(data) ? data : Array.isArray(data?.sessions) ? data.sessions : [];
}

export async function revokeDevice(id: string): Promise<void> {
  await apiRequest(`/api/v1/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ── data controls ────────────────────────────────────────────────── */

export type ModelTraining = { plan: string; eligible_plan: boolean; opted_out: boolean; contributing: boolean };

export async function getModelTraining(): Promise<ModelTraining> {
  return apiRequest("/api/v1/account/privacy/model-training");
}

/** allow=false also deletes everything already collected for training. */
export async function setModelTraining(allow: boolean): Promise<ModelTraining> {
  return apiRequest("/api/v1/account/privacy/model-training", { method: "PUT", body: { allow } });
}

export async function chatsSummary(): Promise<{ chats: number }> {
  return apiRequest("/api/v1/me/chats/summary");
}

export async function deleteAllChats(): Promise<number> {
  const data = await apiRequest<{ deleted?: number }>("/api/v1/me/chats/delete-all", { method: "POST", body: { confirm: "DELETE" } });
  return Number(data?.deleted ?? 0);
}

export async function librarySummary(): Promise<{ items: number; removed: number }> {
  return apiRequest("/api/v1/me/library");
}

export async function restoreLibrary(): Promise<number> {
  const data = await apiRequest<{ restored?: number }>("/api/v1/me/library/restore", { method: "POST", body: {} });
  return Number(data?.restored ?? 0);
}
