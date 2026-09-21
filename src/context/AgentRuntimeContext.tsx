import { createContext, useContext, useMemo, useState } from "react";

// 🔧 نسخة موبايل مؤقتة -- هتتستبدل بالـ Context الحقيقي المنقول من
// الويب في مرحلة الربط.
type AgentRuntimeContextValue = {
  activeAgentId: string | null;
  activeAgentName: string | null;
  setActiveAgentId: (id: string, name: string) => void;
  clearActiveAgent: () => void;
};

const AgentRuntimeContext = createContext<AgentRuntimeContextValue | null>(null);

export function AgentRuntimeProvider({ children }: { children: React.ReactNode }) {
  const [activeAgentId, setId] = useState<string | null>(null);
  const [activeAgentName, setName] = useState<string | null>(null);

  const value = useMemo<AgentRuntimeContextValue>(
    () => ({
      activeAgentId,
      activeAgentName,
      setActiveAgentId: (id, name) => {
        setId(id);
        setName(name);
      },
      clearActiveAgent: () => {
        setId(null);
        setName(null);
      },
    }),
    [activeAgentId, activeAgentName]
  );

  return <AgentRuntimeContext.Provider value={value}>{children}</AgentRuntimeContext.Provider>;
}

export function useAgentRuntime(): AgentRuntimeContextValue {
  const ctx = useContext(AgentRuntimeContext);
  if (!ctx) throw new Error("useAgentRuntime must be used within AgentRuntimeProvider");
  return ctx;
}
