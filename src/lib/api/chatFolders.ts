import { API_BASE_URL } from "./authApi";
import { buildScopedHeaders } from "./scopeHeaders";

const API_PREFIX = "/api/v1";

export type FolderSessionSummary = {
  id: string;
  title: string;
  pinned: boolean;
  starred: boolean;
  unread: boolean;
};

export type FolderSummary = {
  id: string;
  title: string;
  chats: FolderSessionSummary[];
};

function normalizeSessionItem(raw: any): FolderSessionSummary {
  return {
    id: String(raw.id),
    title: raw.title || "Untitled",
    pinned: Boolean(raw.pinned),
    starred: Boolean(raw.starred),
    unread: Boolean(raw.marked_unread),
  };
}

function normalizeFolder(raw: any): FolderSummary {
  return {
    id: String(raw.id),
    title: raw.title || "Untitled",
    chats: Array.isArray(raw.chats)
      ? raw.chats.map(normalizeSessionItem)
      : Array.isArray(raw.sessions)
        ? raw.sessions.map(normalizeSessionItem)
        : [],
  };
}

export async function fetchWorkspaceTree(
  token: string,
  agentId?: string | null,
  workspaceId?: string | null
): Promise<{ folders: FolderSummary[]; unfiled: FolderSessionSummary[] }> {
  try {
    const params = agentId ? `?agent_id=${encodeURIComponent(agentId)}` : "";
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/folders/tree${params}`, {
      headers: buildScopedHeaders(token, { workspaceId, agentId }),
    });
    if (!response.ok) return { folders: [], unfiled: [] };
    const data = await response.json();
    return {
      folders: Array.isArray(data?.folders) ? data.folders.map(normalizeFolder) : [],
      unfiled: Array.isArray(data?.unfiled) ? data.unfiled.map(normalizeSessionItem) : [],
    };
  } catch (error) {
    console.error("[fetchWorkspaceTree]", error);
    return { folders: [], unfiled: [] };
  }
}

export async function createProjectFolder(
  token: string,
  title: string,
  workspaceId?: string | null
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/folders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...buildScopedHeaders(token, { workspaceId }) },
      body: JSON.stringify({ title }),
    });
    return response.ok;
  } catch (error) {
    console.error("[createProjectFolder]", error);
    return false;
  }
}

export async function moveSessionToFolder(
  token: string,
  sessionId: string,
  folderId: string | null
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/folders/move-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ session_id: sessionId, folder_id: folderId }),
    });
    return response.ok;
  } catch (error) {
    console.error("[moveSessionToFolder]", error);
    return false;
  }
}

export async function renameProjectFolder(token: string, folderId: string, title: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/folders/${folderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title }),
    });
    return response.ok;
  } catch (error) {
    console.error("[renameProjectFolder]", error);
    return false;
  }
}

export async function deleteProjectFolder(token: string, folderId: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/folders/${folderId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok;
  } catch (error) {
    console.error("[deleteProjectFolder]", error);
    return false;
  }
}

// 🔧 بديل عام لـ renameSession -- بيقبل أي تركيبة من title/pinned/
// starred/marked_unread، نفس شكل PATCH بتاعة الموقع بالظبط.
export type UpdateSessionPayload = {
  title?: string;
  pinned?: boolean;
  starred?: boolean;
  marked_unread?: boolean;
};

export async function updateSession(
  token: string,
  sessionId: string,
  payload: UpdateSessionPayload
): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    return response.ok;
  } catch (error) {
    console.error("[updateSession]", error);
    return false;
  }
}

export async function renameSession(token: string, sessionId: string, title: string): Promise<boolean> {
  return updateSession(token, sessionId, { title });
}

export async function deleteSession(token: string, sessionId: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/sessions/${sessionId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok;
  } catch (error) {
    console.error("[deleteSession]", error);
    return false;
  }
}
