import { useQuery } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { fetchBootstrap } from "../lib/api/authApi";
import type { WorkspaceSummary } from "../types/sidebar";

export type Subscription = {
  hasSubscription: boolean;
  planName: string;
  planId: number | null;
  billingCycle: string | null;
  status: string;
  renewsAt: string | null;
  scheduledPlanName: string | null;
  scheduledChangeAt: string | null;
  walletBalance: number;
  monthlyCredits: number;
  percentageUsed: number;
};

function normalizePlan(raw: unknown): string {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value.includes("enterprise")) return "enterprise";
  if (value.includes("business")) return "business";
  if (value.includes("pro")) return "pro";
  if (value.includes("starter")) return "starter";
  return "free";
}

// 🔧 نفس فكرة الموقع بالظبط -- نداء واحد وقت الدخول ("Bootstrap")
// بيجيب المستخدم + الـ Workspaces مع بعض، بدل نداءين منفصلين ممكن
// يتعاملوا بشكل مختلف مع Token جديد لسه طالع من ثانية.
export function useBootstrapQuery() {
  return useQuery({
    queryKey: ["bootstrap"],
    queryFn: async () => {
      const token = await getStoredToken();
      if (!token) return null;
      const data = await fetchBootstrap(token);
      if (!data) return null;

      const workspaces: WorkspaceSummary[] = (data.workspaces ?? []).map((w: any) => ({
        id: String(w.id),
        name: w.name || "Untitled Workspace",
        plan: normalizePlan(w.plan_name ?? w.plan),
        planName: w.plan_name ?? null,
        planId: w.plan_id ?? null,
        role: w.role ?? "member",
        walletBalance: Number(w.wallet_balance ?? 0),
        percentageUsed: Number(w.percentage_used ?? 0),
        renewsAt: w.renews_at ?? null,
      }));

      const sub = data.personal_subscription ?? {};
      const subscription: Subscription = {
        hasSubscription: !!sub.has_subscription,
        planName: sub.plan_name || "Free",
        planId: sub.plan_id ?? null,
        billingCycle: sub.billing_cycle ?? null,
        status: sub.status ?? "free",
        renewsAt: sub.renews_at ?? null,
        scheduledPlanName: sub.scheduled_plan_name ?? null,
        scheduledChangeAt: sub.scheduled_change_at ?? null,
        walletBalance: Number(sub.wallet_balance ?? 0),
        monthlyCredits: Number(sub.monthly_credits ?? 0),
        percentageUsed: Number(sub.percentage_used ?? 0),
      };

      return {
        user: { email: data.user?.email ?? "", fullName: data.user?.full_name ?? null },
        workspaces,
        subscription,
      };
    },
  });
}
