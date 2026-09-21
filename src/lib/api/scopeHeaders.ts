// 🔧 نفس الهيدرز اللي الموقع بيحطها تلقائيًا على كل طلب (interceptor
// عام في axios) -- هنا بنبنيها يدوي مرة واحدة ونستخدمها في كل مكان،
// عشان أي endpoint نضيفه بعدين ياخدها صح من غير ما ننسى.
export function buildScopedHeaders(
  token: string,
  opts: { workspaceId?: string | null; agentId?: string | null } = {}
): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };

  const isWorkspace = !!opts.workspaceId;
  headers["X-Space-Type"] = isWorkspace ? "workspace" : "personal";
  headers["X-Scope-Type"] = isWorkspace ? "workspace" : "personal";

  if (opts.workspaceId) headers["X-Workspace-ID"] = opts.workspaceId;
  if (opts.agentId) headers["X-Agent-ID"] = opts.agentId;

  return headers;
}
