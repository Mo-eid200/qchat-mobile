import { useQuery } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { fetchBootstrap } from "../lib/api/authApi";
import type { WorkspaceSummary } from "../types/sidebar";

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
      }));

      return {
        user: { email: data.user?.email ?? "", fullName: data.user?.full_name ?? null },
        workspaces,
      };
    },
  });
}
