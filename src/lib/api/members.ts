import { API_BASE_URL } from "./authApi";

export type MemberRole = "owner" | "admin" | "member";

export type MemberSummary = {
  id: number;
  email: string;
  name: string;
  role: MemberRole;
};

function normalizeMember(raw: any): MemberSummary {
  return {
    id: Number(raw?.id ?? 0),
    email: String(raw?.email ?? ""),
    name: raw?.full_name || raw?.email || "Unknown",
    role: (raw?.role as MemberRole) || "member",
  };
}

export async function fetchWorkspaceMembers(token: string, workspaceId: string): Promise<MemberSummary[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/workspaces/${workspaceId}/members`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
    return items.map(normalizeMember);
  } catch (error) {
    console.error("[fetchWorkspaceMembers]", error);
    return [];
  }
}
