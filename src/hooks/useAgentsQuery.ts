import { useQuery } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { fetchAgents } from "../lib/api/agents";
import type { AgentSummary } from "../types/sidebar";

export function useAgentsQuery(workspaceId?: string | null) {
  return useQuery({
    queryKey: ["agents", workspaceId ?? null],
    queryFn: async (): Promise<AgentSummary[]> => {
      const token = await getStoredToken();
      if (!token) return [];
      const remote = await fetchAgents(token, workspaceId);
      return remote.map((a) => ({ id: a.id, name: a.name }));
    },
  });
}
