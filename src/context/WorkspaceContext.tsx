import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { WorkspaceSummary } from "../types/sidebar";
import { getStoredToken } from "../lib/api/authStorage";
import { activateWorkspace } from "../lib/api/workspaces";
import { useBootstrapQuery } from "../hooks/useBootstrapQuery";

type WorkspaceContextValue = {
  workspaces: WorkspaceSummary[];
  activeWorkspace: WorkspaceSummary | null;
  setActiveWorkspaceId: (id: string | null) => void;
  loading: boolean;
  refreshWorkspaces: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

// 🔧 بقت بتاخد الـ Workspaces من الـ Bootstrap الموحّد (نداء واحد
// وقت الدخول، بالظبط زي الموقع) بدل نداء منفصل لـ /api/v1/workspaces
// -- ده اللي كان بيسبب مشكلة التوقيت بعد Login مباشرة.
export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const qc = useQueryClient();
  const bootstrapQuery = useBootstrapQuery();
  const workspaces = bootstrapQuery.data?.workspaces ?? [];

  const refreshWorkspaces = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ["bootstrap"] });
  }, [qc]);

  const setActiveWorkspaceId = useCallback((id: string | null) => {
    setActiveId(id);
    if (id) {
      getStoredToken().then((token) => {
        if (token) activateWorkspace(token, id);
      });
    }
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspaces,
      activeWorkspace: workspaces.find((w) => w.id === activeId) ?? null,
      setActiveWorkspaceId,
      loading: bootstrapQuery.isLoading,
      refreshWorkspaces,
    }),
    [workspaces, activeId, setActiveWorkspaceId, bootstrapQuery.isLoading, refreshWorkspaces]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
