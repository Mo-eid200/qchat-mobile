import { API_BASE_URL } from "./authApi";
import type { WorkspaceSummary } from "../../types/sidebar";

const API_PREFIX = "/api/v1";

function normalizePlan(raw: unknown): string {
  const value = String(raw ?? "").trim().toLowerCase();
  if (value.includes("enterprise")) return "enterprise";
  if (value.includes("business")) return "business";
  if (value.includes("pro")) return "pro";
  if (value.includes("starter")) return "starter";
  return "free";
}

function normalizeWorkspace(raw: any): WorkspaceSummary {
  return {
    id: String(raw?.id ?? ""),
    name: typeof raw?.name === "string" && raw.name.trim() ? raw.name : "Untitled Workspace",
    plan: normalizePlan(raw?.plan_name ?? raw?.plan),
  };
}

export async function fetchWorkspaces(token: string): Promise<WorkspaceSummary[]> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/workspaces/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    const raw = data?.items ?? data?.workspaces ?? data ?? [];
    return Array.isArray(raw) ? raw.map(normalizeWorkspace).filter((w) => !!w.id) : [];
  } catch (error) {
    console.error("[fetchWorkspaces]", error);
    return [];
  }
}

export async function createWorkspace(token: string, name: string): Promise<WorkspaceSummary | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/workspaces/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const raw = data?.workspace ?? data;
    return raw?.id ? normalizeWorkspace(raw) : null;
  } catch (error) {
    console.error("[createWorkspace]", error);
    return null;
  }
}

export async function renameWorkspace(token: string, workspaceId: string, name: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/workspaces/${workspaceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name }),
    });
    return response.ok;
  } catch (error) {
    console.error("[renameWorkspace]", error);
    return false;
  }
}

export async function activateWorkspace(token: string, workspaceId: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/workspaces/${workspaceId}/activate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok;
  } catch (error) {
    console.error("[activateWorkspace]", error);
    return false;
  }
}
