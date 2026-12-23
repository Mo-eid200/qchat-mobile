import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { API_BASE_URL } from "./authApi";
import { getStoredToken } from "./authStorage";
import { ApiError, apiRequest, scopeHeaders } from "./client";

// Account privacy: download everything (a .zip, shared to Files / Drive /
// mail) and delete the account — the same /api/v1/account endpoints as the
// website, and what the App Store and Google Play require an app to offer.

export async function exportMyData(): Promise<void> {
  const token = await getStoredToken();
  if (!token) throw new ApiError("Please sign in again.", 401);
  const stamp = new Date().toISOString().slice(0, 10);
  const target = new File(Paths.cache, `openqcore-data-${stamp}.zip`);
  if (target.exists) target.delete();
  let file: File;
  try {
    file = await File.downloadFileAsync(`${API_BASE_URL}/api/v1/account/export`, target, {
      headers: scopeHeaders(token),
    });
  } catch (e: any) {
    const msg = String(e?.message || "");
    if (/429/.test(msg)) throw new ApiError("You downloaded your data recently. Please try again a little later.", 429, "EXPORT_COOLDOWN");
    throw new ApiError("The download didn't finish. Please try again.", 0, "EXPORT_FAILED");
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: "application/zip", dialogTitle: "OpenQCore data" });
  }
}

export type DeletionRequest = { confirm_email: string; password?: string; code?: string; reason?: string };

export type DeletionState = { scheduled_for?: string } | null;

/** Schedules the account for deletion (it can be cancelled from the website until then). */
export async function requestAccountDeletion(body: DeletionRequest): Promise<DeletionState> {
  const data = await apiRequest<{ deletion: DeletionState }>("/api/v1/account/deletion", { method: "POST", body });
  return data.deletion;
}
