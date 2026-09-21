import { API_BASE_URL } from "./authApi";

export type ChatModel = {
  id: string;
  name: string;
  description?: string | null;
  generationLabel: string;
  // 🔧 دي المجموعة الحقيقية (core/nexus/nova/quantum) اللي الترتيب
  // والتقسيم بيعتمد عليها -- مش "type" (اللي مش متسقة جوه نفس
  // المجموعة).
  displayGroup: string;
  displayOrder: number;
};

export async function fetchChatModels(
  token: string,
  workspaceId?: string | null,
  agentId?: string | null
): Promise<ChatModel[]> {
  try {
    const params = new URLSearchParams({ product_key: "pulse" });
    if (workspaceId) params.set("workspace_id", workspaceId);
    if (agentId) params.set("agent_id", agentId);

    const response = await fetch(`${API_BASE_URL}/api/v1/models/?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];

    const json = await response.json();
    const raw = Array.isArray(json?.data) ? json.data : [];

    return raw
      .filter((m: any) => m?.id && m?.public_name && m?.is_visible !== false)
      .map((m: any) => ({
        id: String(m.id),
        name: String(m.public_name),
        description: m.description ?? null,
        generationLabel: m.config?.display_gen || m.generation?.label || "G1.0",
        displayGroup: String(m.display_group || "core"),
        displayOrder: Number(m.display_order ?? 0),
      }))
      .sort((a: ChatModel, b: ChatModel) => a.displayOrder - b.displayOrder);
  } catch (error) {
    console.error("[fetchChatModels]", error);
    return [];
  }
}
