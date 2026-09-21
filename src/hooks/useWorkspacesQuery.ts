import { useQuery } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { fetchWorkspaces } from "../lib/api/workspaces";
import type { WorkspaceSummary } from "../types/sidebar";

export function useWorkspacesQuery() {
  return useQuery<WorkspaceSummary[]>({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const token = await getStoredToken();
      if (!token) return [];
      return fetchWorkspaces(token);
    },
  });
}
