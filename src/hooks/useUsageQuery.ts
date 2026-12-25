import { useQuery } from "@tanstack/react-query";
import { getUsageToday } from "../lib/api/usage";

/** Today's usage for the active space; refreshed after every reply. */
export function useUsageQuery(workspaceId?: string | null) {
  return useQuery({
    queryKey: ["usage", workspaceId ?? "personal"],
    queryFn: () => getUsageToday(workspaceId),
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}
