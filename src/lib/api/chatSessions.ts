import { mediaUrls } from "../media";
import type { ChatMessage } from "../../types/chat";
import { API_BASE_URL } from "./authApi";

const CHAT_API_PREFIX = "/api/v1";

export type ChatSessionSummary = {
  id: string;
  title: string | null;
  scope: "personal" | "workspace";
  workspaceId: string | null;
  agentId: string | null;
  folderId: string | null;
  pinned: boolean;
  starred: boolean;
  markedUnread: boolean;
};

export type CreateSessionParams = {
  title?: string;
  folderId?: string | null;
  agentId?: string | null;
  workspaceId?: string | null;
};

function buildCreatePayload(params: CreateSessionParams) {
  const body: Record<string, any> = {
    title: params.title?.trim() || null,
    folder_id: params.folderId ?? null,
  };

  if (params.agentId) {
    body.kind = "agent";
    body.agent_id = params.agentId;
    if (params.workspaceId) body.workspace_id = params.workspaceId;
    return body;
  }

  if (params.workspaceId) {
    body.kind = "workspace";
    body.workspace_id = params.workspaceId;
    return body;
  }

  body.kind = "chat";
  return body;
}

// 🔧 نفس منطق buildSessionParams بتاعة الموقع بالظبط -- بتحدد نطاق
// القائمة المطلوبة (شخصي/Workspace/Agent) كـ query params.
function buildSessionParams(agentId?: string | null, workspaceId?: string | null) {
  const params: Record<string, string> = {};
  if (agentId) {
    params.kind = "agent";
    params.agent_id = agentId;
    if (workspaceId) params.workspace_id = workspaceId;
    return params;
  }
  if (workspaceId) {
    params.kind = "workspace";
    params.workspace_id = workspaceId;
    return params;
  }
  params.kind = "chat";
  return params;
}

function normalizeSession(raw: any): ChatSessionSummary {
  return {
    id: String(raw.id),
    title: raw.title || null,
    scope: raw?.workspace_id ? "workspace" : "personal",
    workspaceId: raw.workspace_id || null,
    agentId: raw.agent_id || null,
    folderId: raw.folder_id || null,
    pinned: Boolean(raw.pinned),
    starred: Boolean(raw.starred),
    markedUnread: Boolean(raw.marked_unread),
  };
}

function normalizeSessions(raw: any): ChatSessionSummary[] {
  const source = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.sessions)
        ? raw.sessions
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
  return source.filter(Boolean).map(normalizeSession);
}

export async function createChatSession(
  token: string,
  params: CreateSessionParams = {}
): Promise<{ id: string } | null> {
  try {
    // ✅ FIX: same root cause as listChatSessions() — the backend
    // reads space context from request.state (X-Space-Type/
    // X-Workspace-ID headers), not from the JSON body's
    // workspace_id field alone. Without these headers, session
    // creation for a workspace could fail (space_type defaulting to
    // "personal" while kind="workspace" is in the body), leaving
    // ensureSession() with no real session id — which is exactly
    // what surfaced as "Couldn't start a session" when voice was the
    // first message (voice always calls ensureSession() itself,
    // unlike typed chat which usually already has a session by the
    // time this matters).
    const isWorkspace = !!params.workspaceId;
    const response = await fetch(`${API_BASE_URL}${CHAT_API_PREFIX}/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "X-Space-Type": isWorkspace ? "workspace" : "user",
        "X-Scope-Type": isWorkspace ? "workspace" : "user",
        ...(isWorkspace ? { "X-Workspace-ID": params.workspaceId as string } : {}),
      },
      body: JSON.stringify(buildCreatePayload(params)),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.id ? { id: String(data.id) } : null;
  } catch (error) {
    console.error("[createChatSession]", error);
    return null;
  }
}

export async function listChatSessions(
  token: string,
  agentId?: string | null,
  workspaceId?: string | null
): Promise<ChatSessionSummary[]> {
  try {
    const params = new URLSearchParams(buildSessionParams(agentId, workspaceId));
    const url = `${API_BASE_URL}${CHAT_API_PREFIX}/sessions?${params}`;
    // ✅ FIX: GET /sessions reads space context from request.state
    // (set by middleware from X-Space-Type/X-Workspace-ID headers —
    // see app/api/deps/workspace_deps.py's get_space_type()), NOT
    // from the workspace_id query param the URL already carries.
    // Without these headers, the backend defaulted to space_type
    // "personal" while kind="workspace" was still in the query
    // string, and validate_list_runtime_filters() rejected the
    // mismatch with a 400 — so "WORKSPACE CHATS" always came back
    // empty (using the personal list) or errored, matching every
    // other endpoint in this app that already sends these headers
    // explicitly (chatStream.ts, voiceChatStream.ts, etc).
    const isWorkspace = !!workspaceId;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Space-Type": isWorkspace ? "workspace" : "user",
        "X-Scope-Type": isWorkspace ? "workspace" : "user",
        ...(isWorkspace ? { "X-Workspace-ID": workspaceId as string } : {}),
      },
    });
    if (!response.ok) return [];
    return normalizeSessions(await response.json());
  } catch (error) {
    console.error("[listChatSessions]", error);
    return [];
  }
}

// Saved messages with their photos, videos and files (from each message's payload).
export async function getChatSessionMessages(token: string, sessionId: string): Promise<ChatMessage[]> {
  try {
    const response = await fetch(`${API_BASE_URL}${CHAT_API_PREFIX}/sessions/${sessionId}/messages`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const raw = await response.json();
    const source = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.messages)
          ? raw.messages
          : Array.isArray(raw?.data)
            ? raw.data
            : [];

    return source
      .filter((m: any) => m?.role === "user" || m?.role === "assistant")
      .map((m: any, i: number): ChatMessage => {
        const p = m?.payload && typeof m.payload === "object" ? m.payload : {};
        const docList = Array.isArray(p.documents) ? p.documents : Array.isArray(p.files) ? p.files : null;
        const files = docList
          ? docList
              .map((d: any) => (typeof d === "string" ? { url: d } : d?.url ? { url: d.url, name: d.name || d.title, mimeType: d.mimeType || d.content_type, size: d.size } : null))
              .filter(Boolean)
          : [];
        return {
          id: m?.id ? String(m.id) : `m-${i}`,
          role: m.role as "user" | "assistant",
          text: typeof m?.content === "string" ? m.content : "",
          createdAt: m?.created_at ? new Date(m.created_at).getTime() : Date.now(),
          images: mediaUrls(p.images),
          videos: mediaUrls(p.videos),
          files,
          actions: Array.isArray(p.connector) ? p.connector.filter((a: any) => a?.id) : [],
          steps: Array.isArray(p.steps) ? p.steps : undefined,
          clarify: Array.isArray(p.clarify?.questions) && p.clarify.questions.length ? p.clarify : undefined,
          forge: Array.isArray(p.forge) && p.forge.length ? p.forge : undefined,
          iris: Array.isArray(p.iris) && p.iris.length ? p.iris : undefined,
        };
      })
      .filter((m: ChatMessage) => m.text.trim() || m.images?.length || m.videos?.length || m.files?.length || m.actions?.length || m.clarify || m.forge?.length || m.iris?.length);
  } catch (error) {
    console.error("[getChatSessionMessages]", error);
    return [];
  }
}
