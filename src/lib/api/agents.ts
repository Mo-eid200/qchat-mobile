import { API_BASE_URL } from "./authApi";

export type AgentSummaryRemote = { id: string; name: string; icon?: string };

export async function fetchAgents(
  token: string,
  workspaceId?: string | null
): Promise<AgentSummaryRemote[]> {
  try {
    const url = workspaceId
      ? `${API_BASE_URL}/api/v1/workspaces/${workspaceId}/agents`
      : `${API_BASE_URL}/api/v1/console/agents/?limit=20&offset=0`;

    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) return [];
    const data = await response.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map((a: any) => ({
      id: String(a.id),
      name: String(a.name || ""),
      icon: a.icon || "cpu",
    }));
  } catch (error) {
    console.error("[fetchAgents]", error);
    return [];
  }
}
