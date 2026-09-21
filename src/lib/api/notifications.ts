import { API_BASE_URL } from "./authApi";

export type NotificationCategory = "security" | "workspace" | "billing" | "support" | "agents";

export type AppNotification = {
  id: number;
  category: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

function normalizeNotification(raw: any): AppNotification {
  return {
    id: Number(raw?.id ?? 0),
    category: String(raw?.category ?? "security"),
    type: String(raw?.type ?? ""),
    title: String(raw?.title ?? ""),
    body: raw?.body ?? null,
    link: raw?.link ?? null,
    isRead: Boolean(raw?.is_read),
    createdAt: String(raw?.created_at ?? ""),
  };
}

export async function fetchNotifications(token: string, limit = 30): Promise<AppNotification[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/notifications?limit=${limit}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return [];
    const raw = await response.json();
    return Array.isArray(raw) ? raw.map(normalizeNotification) : [];
  } catch (error) {
    console.error("[fetchNotifications]", error);
    return [];
  }
}

export async function fetchUnreadCount(token: string): Promise<number> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return 0;
    const data = await response.json();
    return Number(data?.count ?? 0);
  } catch (error) {
    console.error("[fetchUnreadCount]", error);
    return 0;
  }
}

export async function markNotificationRead(token: string, id: number): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/notifications/${id}/read`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok;
  } catch (error) {
    console.error("[markNotificationRead]", error);
    return false;
  }
}

export async function markAllNotificationsRead(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/notifications/read-all`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.ok;
  } catch (error) {
    console.error("[markAllNotificationsRead]", error);
    return false;
  }
}
