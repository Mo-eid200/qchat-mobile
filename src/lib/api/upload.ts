import { API_BASE_URL } from "./authApi";
import { getStoredToken } from "./authStorage";
import { ApiError, readApiError, scopeHeaders, uiText, type Scope } from "./client";

// Uploads a picked photo or file to /api/v1/upload (the same endpoint the
// website uses) and returns its stored URL. The file counts toward the
// active space's storage (the person, or the workspace).

export type UploadResult = {
  url: string;
  kind: "image" | "video" | "audio" | "document" | "other";
  content_type?: string;
  bytes?: number;
  filename?: string;
};

export type LocalFile = { uri: string; name: string; mimeType: string };

export function uploadFile(
  file: LocalFile,
  scope: Scope = {},
  onProgress?: (fraction: number) => void
): { promise: Promise<UploadResult>; abort: () => void } {
  const xhr = new XMLHttpRequest();
  const promise = (async () => {
    const token = await getStoredToken();
    if (!token) throw readApiError("", 401);
    return new Promise<UploadResult>((resolve, reject) => {
      xhr.open("POST", `${API_BASE_URL}/api/v1/upload`);
      const headers = scopeHeaders(token, scope);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.timeout = 120000;
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const body = JSON.parse(xhr.responseText || "{}");
            if (!body?.url) throw new Error("no url");
            resolve(body as UploadResult);
          } catch {
            reject(readApiError("", 500));
          }
        } else {
          reject(readApiError(xhr.responseText || "", xhr.status));
        }
      };
      xhr.onerror = () => reject(new ApiError(uiText("err_network"), 0, "NETWORK"));
      xhr.ontimeout = () => reject(new ApiError(uiText("err_timeout"), 408, "TIMEOUT"));
      const form = new FormData();
      // React Native's FormData takes {uri, name, type} for a local file
      form.append("file", { uri: file.uri, name: file.name, type: file.mimeType } as any);
      xhr.send(form);
    });
  })();
  return { promise, abort: () => xhr.abort() };
}
