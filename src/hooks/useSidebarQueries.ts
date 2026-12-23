import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStoredToken } from "../lib/api/authStorage";
import { listChatSessions } from "../lib/api/chatSessions";
import {
  createProjectFolder,
  deleteProjectFolder,
  deleteSession,
  fetchWorkspaceTree,
  moveSessionToFolder,
  renameProjectFolder,
  renameSession,
  updateSession,
} from "../lib/api/chatFolders";
import type { ProjectFolder, SessionItem } from "../types/sidebar";

// 🔧 مفتاح واحد ثابت لكل تركيبة (agent/workspace) -- React Query
// بيستخدمه عشان يعرف إمتى البيانات "نفسها" (يستخدم الكاش) وإمتى
// لازم يجيب بيانات جديدة (تركيبة مختلفة).
function sessionsKey(agentId?: string | null, workspaceId?: string | null) {
  return ["sessions", agentId ?? null, workspaceId ?? null] as const;
}
function foldersKey(agentId?: string | null, workspaceId?: string | null) {
  return ["folders", agentId ?? null, workspaceId ?? null] as const;
}

export function useSessionsQuery(agentId?: string | null, workspaceId?: string | null, enabled = true) {
  return useQuery({
    enabled,
    queryKey: sessionsKey(agentId, workspaceId),
    queryFn: async (): Promise<SessionItem[]> => {
      const token = await getStoredToken();
      if (!token) return [];
      const raw = await listChatSessions(token, agentId, workspaceId);
      return raw.map((s) => ({
        id: s.id,
        title: s.title || "Untitled",
        pinned: s.pinned,
        starred: s.starred,
        unread: s.markedUnread,
      }));
    },
  });
}

export function useFoldersQuery(agentId?: string | null, workspaceId?: string | null, enabled = true) {
  return useQuery({
    enabled,
    queryKey: foldersKey(agentId, workspaceId),
    queryFn: async (): Promise<ProjectFolder[]> => {
      const token = await getStoredToken();
      if (!token) return [];
      const tree = await fetchWorkspaceTree(token, agentId, workspaceId);
      return tree.folders.map((f) => ({ id: f.id, title: f.title, chats: f.chats }));
    },
  });
}

// 🔧 كل الـ mutations هنا مبنية على نفس فكرة onMutate/onError: نحدّث
// الكاش المحلي فورًا (الواجهة بتتغيّر لحظيًا)، وبعدين نبعت الطلب
// الحقيقي في الخلفية. لو فشل، بنرجّع القيمة القديمة تلقائي.
export function useSidebarMutations(agentId?: string | null, workspaceId?: string | null) {
  const qc = useQueryClient();
  const sKey = sessionsKey(agentId, workspaceId);
  const fKey = foldersKey(agentId, workspaceId);

  function snapshot() {
    return {
      prevSessions: qc.getQueryData<SessionItem[]>(sKey),
      prevFolders: qc.getQueryData<ProjectFolder[]>(fKey),
    };
  }
  function rollback(ctx: { prevSessions?: SessionItem[]; prevFolders?: ProjectFolder[] } | undefined) {
    if (ctx?.prevSessions) qc.setQueryData(sKey, ctx.prevSessions);
    if (ctx?.prevFolders) qc.setQueryData(fKey, ctx.prevFolders);
  }
  function patchSessionInCache(id: string, patch: Partial<SessionItem>) {
    qc.setQueryData<SessionItem[]>(sKey, (old = []) => old.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    qc.setQueryData<ProjectFolder[]>(fKey, (old = []) =>
      old.map((f) => ({ ...f, chats: f.chats?.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))
    );
  }
  function invalidate() {
    qc.invalidateQueries({ queryKey: sKey });
    qc.invalidateQueries({ queryKey: fKey });
  }

  const toggleStarMutation = useMutation({
    mutationFn: async (vars: { id: string; starred: boolean }) => {
      const token = await getStoredToken();
      if (token) await updateSession(token, vars.id, { starred: vars.starred });
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: sKey });
      const ctx = snapshot();
      patchSessionInCache(vars.id, { starred: vars.starred });
      return ctx;
    },
    onError: (_e, _v, ctx) => rollback(ctx),
  });

  const renameSessionMutation = useMutation({
    mutationFn: async (vars: { id: string; title: string }) => {
      const token = await getStoredToken();
      if (token) await renameSession(token, vars.id, vars.title);
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: sKey });
      const ctx = snapshot();
      patchSessionInCache(vars.id, { title: vars.title });
      return ctx;
    },
    onError: (_e, _v, ctx) => rollback(ctx),
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (id: string) => {
      const token = await getStoredToken();
      if (token) await deleteSession(token, id);
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: sKey });
      const ctx = snapshot();
      qc.setQueryData<SessionItem[]>(sKey, (old = []) => old.filter((s) => s.id !== id));
      qc.setQueryData<ProjectFolder[]>(fKey, (old = []) => old.map((f) => ({ ...f, chats: f.chats?.filter((c) => c.id !== id) })));
      return ctx;
    },
    onError: (_e, _id, ctx) => rollback(ctx),
  });

  // 🔧 دي أقل تكرارًا وبتغيّر هيكل القائمة (مش بس خاصية) -- بنعتمد
  // على invalidate (إعادة جلب حقيقية) بدل تحديث محلي متوقّع، أبسط
  // وأأمن لعمليات هيكلية زي دي.
  const moveToFolderMutation = useMutation({
    mutationFn: async (vars: { sessionId: string; folderId: string }) => {
      const token = await getStoredToken();
      if (token) await moveSessionToFolder(token, vars.sessionId, vars.folderId);
    },
    onSuccess: invalidate,
  });

  const createFolderMutation = useMutation({
    mutationFn: async (title: string) => {
      const token = await getStoredToken();
      if (token) await createProjectFolder(token, title, workspaceId ?? null);
    },
    onSuccess: invalidate,
  });

  const renameFolderMutation = useMutation({
    mutationFn: async (vars: { id: string; title: string }) => {
      const token = await getStoredToken();
      if (token) await renameProjectFolder(token, vars.id, vars.title);
    },
    onSuccess: invalidate,
  });

  const deleteFolderMutation = useMutation({
    mutationFn: async (id: string) => {
      const token = await getStoredToken();
      if (token) await deleteProjectFolder(token, id);
    },
    onSuccess: invalidate,
  });

  return {
    toggleStar: (id: string, starred: boolean) => toggleStarMutation.mutate({ id, starred }),
    renameSession: (id: string, title: string) => renameSessionMutation.mutate({ id, title }),
    deleteSession: (id: string) => deleteSessionMutation.mutate(id),
    moveToFolder: (sessionId: string, folderId: string) => moveToFolderMutation.mutate({ sessionId, folderId }),
    createFolder: (title: string) => createFolderMutation.mutate(title),
    renameFolder: (id: string, title: string) => renameFolderMutation.mutate({ id, title }),
    deleteFolder: (id: string) => deleteFolderMutation.mutate(id),
    invalidate,
  };
}
