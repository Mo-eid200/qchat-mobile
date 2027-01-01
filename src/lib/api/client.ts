import type { LangCode } from "../../context/LanguageContext";
import { getT, type TranslationKey } from "../../i18n";
import { API_BASE_URL } from "./authApi";
import { endSession, getStoredToken, renewSession } from "./authStorage";

// =====================================================================
// One way to call the OpenQCore API from the app: the signed-in token,
// the active space (personal or a workspace), the app's language, and
// errors turned into one readable shape — the same contract the website
// uses, so a screen never has to parse raw JSON errors itself.
// =====================================================================

let uiLanguage = "en";
/** Called by LanguageProvider so requests (and status lines) follow the app's language. */
export function setUiLanguage(code: string) {
  uiLanguage = code || "en";
}
export function getUiLanguage() {
  return uiLanguage;
}

/** A text in the app's language, for errors made outside a screen. */
export const uiText = (key: TranslationKey) => getT(uiLanguage as LangCode)(key);

export type Scope = { workspaceId?: string | null; agentId?: string | null };

export function scopeHeaders(token: string, scope: Scope = {}): Record<string, string> {
  const space = scope.workspaceId ? "workspace" : "personal";
  const h: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "X-Space-Type": space,
    "X-Scope-Type": space,
    "X-UI-Language": uiLanguage,
    "X-Client": "qchat-mobile",
  };
  if (scope.workspaceId) h["X-Workspace-ID"] = scope.workspaceId;
  if (scope.agentId) h["X-Agent-ID"] = scope.agentId;
  return h;
}

/** Codes the app shows as an upgrade prompt rather than an error. */
export const LIMIT_CODES = new Set(["WALLET_EXHAUSTED", "UPGRADE_REQUIRED", "FREE_LIMIT_REACHED"]);

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 0, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
  get isLimit() {
    return LIMIT_CODES.has(this.code);
  }
}

/** Reads any error body the API sends ({error:{code,message}}, {detail:...}, text). */
export function readApiError(raw: string, status = 0): ApiError {
  let message = "";
  let code = "";
  try {
    const parsed = JSON.parse(raw);
    const e = parsed?.error ?? parsed?.detail ?? parsed;
    if (typeof e === "string") message = e;
    else {
      code = typeof e?.code === "string" ? e.code : "";
      message = typeof e?.message === "string" ? e.message : "";
      if (!message && Array.isArray(parsed?.detail)) message = parsed.detail[0]?.msg || "";
    }
  } catch {
    message = raw && !raw.trim().startsWith("<") ? raw.slice(0, 300) : "";
  }
  if (!message) {
    message =
      status === 401 ? uiText("err_session_ended")
      : status >= 500 ? uiText("err_service")
      : uiText("error_generic");
  }
  return new ApiError(message, status, code);
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  scope?: Scope;
  token?: string | null;
  timeoutMs?: number;
};

/** JSON request to the API; throws ApiError with a readable message.
 *  A 401 renews the session once and tries again; if the session is over,
 *  the app goes back to the sign-in screen (see authStorage.onSessionEnded). */
export async function apiRequest<T = any>(path: string, opts: RequestOptions = {}): Promise<T> {
  try {
    return await apiRequestOnce<T>(path, opts);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || e.code === "NO_TOKEN" || opts.token) throw e;
    const r = await renewSession();
    if ("token" in r) return apiRequestOnce<T>(path, { ...opts, token: r.token });
    if ("ended" in r) await endSession();
    throw e;
  }
}

async function apiRequestOnce<T = any>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = opts.token ?? (await getStoredToken());
  if (!token) throw new ApiError(uiText("err_signin_again"), 401, "NO_TOKEN");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 30000);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: opts.method ?? "GET",
      headers: {
        ...scopeHeaders(token, opts.scope),
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) throw readApiError(text, res.status);
    return (text ? JSON.parse(text) : {}) as T;
  } catch (e: any) {
    if (e instanceof ApiError) throw e;
    if (e?.name === "AbortError") throw new ApiError(uiText("err_timeout"), 0, "TIMEOUT");
    throw new ApiError(uiText("err_network"), 0, "NETWORK");
  } finally {
    clearTimeout(timer);
  }
}
