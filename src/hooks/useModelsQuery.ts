import { useQuery } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { fetchChatModels } from "../lib/api/models";

export function useModelsQuery(workspaceId?: string | null, agentId?: string | null) {
  return useQuery({
    queryKey: ["models", workspaceId ?? null, agentId ?? null],
    queryFn: async () => {
      const token = await getStoredToken();
      if (!token) return [];
      return fetchChatModels(token, workspaceId, agentId);
    },
  });
}
