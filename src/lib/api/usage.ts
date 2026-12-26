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
  plan_balance?: number;
  addon_balance?: number;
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

/**
 * What the ring shows: 0–1 left, the state that colours it, and the figure in
 * its middle — messages left today (free) or the plan's Q-Power left in %.
 */
export function ringOf(
  u?: UsageToday | null
): { left: number; state: "ok" | "low" | "out"; segments: number; label: string } | null {
  if (!u || u.plan === "dev") return null;
  if (u.plan === "free") {
    const limit = Math.max(1, u.free_limit || 3);
    const leftCount = Math.max(0, limit - (u.free_used || 0));
    return {
      left: leftCount / limit,
      state: leftCount === 0 ? "out" : leftCount === 1 ? "low" : "ok",
      segments: limit,
      label: String(leftCount),
    };
  }
  const left = Math.max(0, Math.min(1, (u.percent_left ?? 100) / 100));
  const nearCeiling = u.paid_limit > 0 && u.paid_used >= u.paid_limit * 0.9;
  // the plan's own Q-Power can run out while add-ons still cover use: amber, not red
  const anything = (u.wallet_balance ?? 0) > 0;
  const state = !anything ? "out" : left <= 0 || left < 0.15 || nearCeiling ? "low" : "ok";
  return { left, state, segments: 0, label: `${Math.round(left * 100)}%` };
}
