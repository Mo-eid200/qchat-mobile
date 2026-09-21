import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "../lib/api/notifications";

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const token = await getStoredToken();
      if (!token) return [];
      return fetchNotifications(token);
    },
  });
}

export function useUnreadCountQuery() {
  return useQuery({
    queryKey: ["notifications-unread-count"],
    queryFn: async () => {
      const token = await getStoredToken();
      if (!token) return 0;
      return fetchUnreadCount(token);
    },
  });
}

export function useNotificationMutations() {
  const qc = useQueryClient();

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = await getStoredToken();
      if (token) await markNotificationRead(token, id);
    },
    onMutate: async (id) => {
      qc.setQueryData<AppNotification[]>(["notifications"], (old = []) =>
        old.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      qc.invalidateQueries({ queryKey: ["notifications-unread-count"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const token = await getStoredToken();
      if (token) await markAllNotificationsRead(token);
    },
    onMutate: async () => {
      qc.setQueryData<AppNotification[]>(["notifications"], (old = []) => old.map((n) => ({ ...n, isRead: true })));
      qc.invalidateQueries({ queryKey: ["notifications-unread-count"] });
    },
  });

  return {
    markRead: (id: number) => markReadMutation.mutate(id),
    markAllRead: () => markAllReadMutation.mutate(),
  };
}
