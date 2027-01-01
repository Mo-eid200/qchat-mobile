import { appCheckHeaders } from "../security/appCheck";
import { getUiLanguage, uiText } from "./client";

export const API_BASE_URL = "https://api.openqcore.com";

// =====================================================================
// Mirrors app/lib/api/auth/auth.api.ts's real endpoints exactly, so
// the mobile app speaks the SAME backend contract as the web app --
// no new backend work needed for email/password login, register, or
// MFA.
// =====================================================================

export class MfaRequiredError extends Error {
  challengeId: string;
  constructor(challengeId: string) {
    super("MFA required");
    this.challengeId = challengeId;
  }
}

async function authFetch(path: string, body: object, extraHeaders: Record<string, string> = {}) {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-UI-Language": getUiLanguage(), ...extraHeaders },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(uiText("err_network"));
  }

  const data = await res.json().catch(() => ({}));

  // An account with two-step sign-in: the password was right, and the server
  // answers 200 with a challenge instead of a token. The code step follows.
  if (data?.mfa_required && data?.challenge_id) {
    throw new MfaRequiredError(String(data.challenge_id));
  }

  if (!res.ok) {
    const sent = data?.error?.message || data?.detail?.message || data?.detail;
    const code = data?.error?.code || data?.detail?.code;
    // the everyday answers in the app's language; anything else as the server says it
    const message =
      code === "INVALID_MFA_CODE" ? uiText("err_code_wrong")
      : path.endsWith("/auth/login") && /incorrect email or password/i.test(String(sent)) ? uiText("err_signin_wrong")
      : path.endsWith("/auth/register") && /already exists/i.test(String(sent)) ? uiText("err_account_exists")
      : res.status >= 500 ? uiText("err_service")
      : typeof sent === "string" && sent ? sent
      : uiText("error_generic");
    throw new Error(message);
  }

  return data;
}

export async function apiLogin(email: string, password: string) {
  return authFetch("/api/v1/auth/login", { email, password }, await appCheckHeaders("login", email));
}

export async function apiRegister(email: string, password: string, fullName: string) {
  return authFetch(
    "/api/v1/auth/register",
    { email, password, full_name: fullName },
    await appCheckHeaders("signup", email)
  );
}

/** Emails a link to set a new password. Always answers the same way,
 *  whether or not the address has an account. */
export async function requestPasswordReset(email: string) {
  return authFetch("/api/v1/auth/password/forgot", { email });
}

export async function verifyMfaLogin(challengeId: string, code: string) {
  return authFetch("/api/v1/auth/mfa/verify-login", {
    challenge_id: challengeId,
    code,
  });
}

// Saves the date of birth ("YYYY-MM-DD") on the person's settings, the same
// field the website's Personalization page uses. Best-effort: sign-up has
// already succeeded by the time this runs.
export async function saveBirthday(token: string, birthday: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/me/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ personalization: { birthday } }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function pickTokenFromResponse(data: any): string {
  return data?.access_token || data?.token || data?.jwt || data?.data?.access_token || "";
}

export async function fetchBootstrap(token: string) {
  const res = await fetch(`${API_BASE_URL}/api/v1/bootstrap`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Space-Type": "personal",
      "X-Scope-Type": "personal",
    },
  });

  if (!res.ok) return null;
  return res.json();
}
export type CurrentUser = { email: string; fullName: string | null };

export async function fetchCurrentUser(token: string): Promise<CurrentUser | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    const data = await response.json();
    const raw = data?.user ?? data;
    return { email: raw?.email ?? "", fullName: raw?.full_name ?? null };
  } catch (error) {
    console.error("[fetchCurrentUser]", error);
    return null;
  }
}

