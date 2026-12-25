import { apiRequest } from "./client";

// Today's usage for the ring in the header, and the one-shot
// "Memory updated" note for a chat — both from /api/v1/bootstrap.

export type UsageToday = {
  scope: "user" | "workspace";
  plan: "free" | "paid" | "dev";
  free_used: number;
  free_limit: number;
  wallet_balance: number;
  monthly_credits: number;
  percent_left: number;
  paid_used: number;
  paid_limit: number;
  resets_in: number;
};

export function getUsageToday(workspaceId?: string | null): Promise<UsageToday> {
  return apiRequest<UsageToday>("/api/v1/bootstrap/usage", { scope: { workspaceId }, timeoutMs: 12000 });
}

export async function takeMemoryNote(sessionId: string): Promise<{ updated: boolean; count: number }> {
  try {
    return await apiRequest(`/api/v1/bootstrap/memory-note?session_id=${encodeURIComponent(sessionId)}`, { timeoutMs: 8000 });
  } catch {
    return { updated: false, count: 0 };
  }
}

/** What the ring shows: 0–1 left, and the state that colours it. */
export function ringOf(u?: UsageToday | null): { left: number; state: "ok" | "low" | "out"; segments: number } | null {
  if (!u || u.plan === "dev") return null;
  if (u.plan === "free") {
    const limit = Math.max(1, u.free_limit || 3);
    const leftCount = Math.max(0, limit - (u.free_used || 0));
    return { left: leftCount / limit, state: leftCount === 0 ? "out" : leftCount === 1 ? "low" : "ok", segments: limit };
  }
  const left = Math.max(0, Math.min(1, (u.percent_left ?? 100) / 100));
  const nearCeiling = u.paid_limit > 0 && u.paid_used >= u.paid_limit * 0.9;
  return { left, state: left <= 0 ? "out" : left < 0.15 || nearCeiling ? "low" : "ok", segments: 0 };
}
