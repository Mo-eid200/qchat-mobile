import { apiRequest } from "./client";

// Plans, add-ons and checkout: the same /api/v1/billing endpoints and the
// same payment provider as the website. client="qchat-mobile" makes the
// payment page return to the app when it's done.

export type Plan = {
  id: number;
  name: string;
  plan_type: "personal" | "workspace" | "company" | string;
  monthly_credits: number | null;
  seat_limit: number | null;
  storage_gb: number | null;
  has_api: boolean;
  has_priority_queue: boolean;
  monthly_price: number | null;
  yearly_price: number | null;
};

export type AddonPack = { id: number; name: string; units: number; price: number; currency: string };

export type Cycle = "monthly" | "yearly";

export type CheckoutResult = {
  scheduled: boolean;
  checkout_url: string | null;
  message?: string;
  scheduled_change_at?: string;
};

export const APP_CLIENT = "qchat-mobile";
export const APP_BILLING_RETURN = "qchat://billing";

/** A plan's name as people see it: "starter" → "Starter", "workspace_free" → "Free". */
export const planTitle = (name?: string | null): string => {
  const n = (name ?? "").trim();
  if (!n || /(^|_)free$/i.test(n)) return "Free";
  return n.charAt(0).toUpperCase() + n.slice(1);
};

/** Plans on offer: paid ones and Enterprise. An account can still be on the
 *  free allowance, but it is not shown as a plan to choose. */
export const isOffered = (p: { name: string; monthly_price?: number | null }): boolean =>
  p.name.toLowerCase() === "enterprise" || Number(p.monthly_price ?? 0) > 0;

export async function getPlans(): Promise<Plan[]> {
  const data = await apiRequest<{ plans: Plan[] }>("/api/v1/billing/plans");
  return (data.plans ?? []).filter(isOffered).map((p) => ({ ...p, name: planTitle(p.name) }));
}

export async function getAddonPacks(): Promise<AddonPack[]> {
  const data = await apiRequest<{ addons: AddonPack[] }>("/api/v1/billing/addons");
  return data.addons ?? [];
}

export async function createCheckout(planId: number, cycle: Cycle, target: "user" | "workspace", workspaceId?: string | null) {
  return apiRequest<CheckoutResult>("/api/v1/billing/checkout", {
    method: "POST",
    body: { plan_id: planId, billing_cycle: cycle, target_type: target, workspace_id: workspaceId || null, client: APP_CLIENT },
    scope: { workspaceId: target === "workspace" ? workspaceId : null },
  });
}

export async function createAddonCheckout(packId: number, target: "user" | "workspace", workspaceId?: string | null) {
  return apiRequest<{ checkout_url: string }>("/api/v1/billing/addons/checkout", {
    method: "POST",
    body: { addon_pack_id: packId, target_type: target, workspace_id: workspaceId || null, client: APP_CLIENT },
    scope: { workspaceId: target === "workspace" ? workspaceId : null },
  });
}

/** A workspace member (not admin) asks the owners to upgrade or add Q-Power. */
export async function requestWorkspaceUpgrade(workspaceId: string, kind: "plan" | "addons") {
  return apiRequest(`/api/v1/billing/workspaces/${workspaceId}/request-upgrade`, {
    method: "POST",
    body: { request_type: kind },
    scope: { workspaceId },
  });
}

export function isFreePlanName(name?: string | null) {
  return !name || /^free$/i.test(String(name).trim());
}

/** Plans of one kind, cheapest first, Enterprise last. */
export function plansOfKind(plans: Plan[], kind: "personal" | "workspace"): Plan[] {
  const list = plans
    .filter((p) => (kind === "personal" ? p.plan_type === "personal" : p.plan_type === "workspace" || p.plan_type === "company"))
    .sort((a, b) => (a.monthly_price ?? 0) - (b.monthly_price ?? 0));
  const ent = list.filter((p) => p.name.toLowerCase() === "enterprise");
  return [...list.filter((p) => p.name.toLowerCase() !== "enterprise"), ...ent];
}
