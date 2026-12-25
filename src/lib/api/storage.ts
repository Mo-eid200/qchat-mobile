import { apiRequest, type Scope } from "./client";

// Storage (/api/v1/storage): what the active account keeps — the person, or
// the workspace's shared space — its plan's limit, and deleting files. The
// same endpoints the website's Library page uses.

export type StorageKind = "image" | "video" | "document" | "knowledge" | "file" | "forge";
export const STORAGE_KINDS: StorageKind[] = ["image", "video", "document", "knowledge", "file", "forge"];

export type StorageUsage = {
  owner_type: "user" | "workspace";
  owner_id: string;
  used_bytes: number;
  /** null: no limit on this plan */
  limit_bytes: number | null;
  percent: number;
  state: "ok" | "near" | "full";
  by_kind: Partial<Record<StorageKind, number>>;
  files: number;
  near_percent: number;
};

export type StorageFile = {
  id: string;
  kind: StorageKind;
  bytes: number;
  name: string;
  url: string | null;
  created_by: string | null;
  /** Forge projects are removed from Forge, not here */
  deletable: boolean;
  created_at: string | null;
};

export function storageUsage(scope?: Scope): Promise<StorageUsage> {
  return apiRequest("/api/v1/storage", { scope });
}

export function storageFiles(
  params: { kind?: StorageKind; sort?: "newest" | "largest"; offset?: number; limit?: number },
  scope?: Scope
): Promise<{ items: StorageFile[]; total: number }> {
  const q = new URLSearchParams();
  if (params.kind) q.set("kind", params.kind);
  q.set("sort", params.sort ?? "newest");
  q.set("offset", String(params.offset ?? 0));
  q.set("limit", String(params.limit ?? 60));
  return apiRequest(`/api/v1/storage/files?${q.toString()}`, { scope });
}

export function deleteStorageFiles(
  ids: string[],
  scope?: Scope
): Promise<{ deleted: string[]; freed_bytes: number; usage: StorageUsage }> {
  return apiRequest("/api/v1/storage/files/delete", { method: "POST", body: { ids }, scope, timeoutMs: 60000 });
}

export function formatBytes(n: number | null | undefined, unlimited = "∞"): string {
  if (n == null) return unlimited;
  const gb = 1024 ** 3;
  if (n >= gb) return `${(n / gb).toFixed(n >= 10 * gb ? 0 : 1).replace(/\.0$/, "")} GB`;
  if (n >= 1024 ** 2) return `${Math.round(n / 1024 ** 2)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}
