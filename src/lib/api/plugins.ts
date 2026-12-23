import { apiRequest } from "./client";

// Connected apps (GitHub, Google Drive, Notion, Slack) and built-in tools,
// the same /api/v1/plugins and /api/v1/connectors endpoints as the website.

export type PluginStatus = "active" | "soon" | "connected" | "available" | "not_configured";

export type Plugin = {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  kind: "built_in" | "connector";
  status: PluginStatus;
  enabled?: boolean;
  price?: string;
  account_name?: string | null;
  tools?: { name: string; writes: boolean }[];
};

export const APP_PLUGINS_RETURN = "qchat://plugins";

export async function fetchMyPlugins(): Promise<Plugin[]> {
  const data = await apiRequest<{ plugins: Plugin[] }>("/api/v1/plugins/mine");
  return Array.isArray(data?.plugins) ? data.plugins : [];
}

export async function setPluginEnabled(id: string, enabled: boolean): Promise<void> {
  await apiRequest(`/api/v1/plugins/${encodeURIComponent(id)}`, { method: "PUT", body: { enabled } });
}

export async function connectApp(id: string): Promise<string> {
  const data = await apiRequest<{ authorize_url: string }>(`/api/v1/connectors/${encodeURIComponent(id)}/connect`, {
    method: "POST",
    body: { return_to: APP_PLUGINS_RETURN },
  });
  return data.authorize_url;
}

export async function disconnectApp(id: string): Promise<void> {
  await apiRequest(`/api/v1/connectors/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ── Changes Quark prepared in a connected app, waiting for Confirm ───── */

export type ConnectorAction = {
  id: string;
  provider: "github" | "google_drive" | "notion" | "slack" | string;
  kind: string;
  summary: string;
  params: Record<string, unknown>;
  status: "pending" | "running" | "done" | "failed" | "cancelled" | "expired";
  result?: { url?: string; number?: number } | null;
  error?: string | null;
};

export async function getConnectorAction(id: string): Promise<ConnectorAction> {
  return apiRequest<ConnectorAction>(`/api/v1/connectors/actions/${id}`);
}

export async function confirmConnectorAction(id: string): Promise<ConnectorAction> {
  return apiRequest<ConnectorAction>(`/api/v1/connectors/actions/${id}/confirm`, { method: "POST", body: {} });
}

export async function cancelConnectorAction(id: string): Promise<ConnectorAction> {
  return apiRequest<ConnectorAction>(`/api/v1/connectors/actions/${id}/cancel`, { method: "POST", body: {} });
}
