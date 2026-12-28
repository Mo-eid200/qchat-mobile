import * as Device from "expo-device";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_BASE_URL } from "./authApi";

// =====================================================================
// 🔐 The signed-in session on this phone.
//
// Two secrets live in the OS keychain (iOS Keychain / Android Keystore):
// - the access token every request sends (valid JWT_EXPIRE_HOURS, 12h);
// - a device key, issued right after signing in, that buys a new access
//   token whenever the current one is about to run out — so the app stays
//   signed in for as long as it's used (the key expires after 90 days
//   without use, and on sign-out or a password change).
//
// getStoredToken() is what every request calls: it hands back a token that
// is still valid, renewing it first when needed. When the session really is
// over (key revoked, account disabled), it is cleared and the app is told
// (onSessionEnded) so it goes back to the sign-in screen instead of showing
// empty screens.
// =====================================================================

const TOKEN_KEY = "qxt_access_token";
const DEVICE_KEY = "qxt_device_key";
/** renew when less than this is left */
const RENEW_BEFORE_MS = 30 * 60 * 1000;

async function read(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}
async function write(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // ignore -- storage errors never block the app
  }
}
async function remove(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
}

function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=");
  if (typeof globalThis.atob === "function") return globalThis.atob(b64);
  // tiny fallback, only if atob is missing
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  let buf = 0;
  let bits = 0;
  for (const c of b64.replace(/=+$/, "")) {
    buf = (buf << 6) | chars.indexOf(c);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((buf >> bits) & 0xff);
    }
  }
  return out;
}

/** When the token runs out (ms since epoch), or null when it can't be read. */
export function tokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(b64urlDecode(token.split(".")[1] || ""));
    return typeof payload?.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

// ── session-ended signal ─────────────────────────────────────────────
type Listener = () => void;
const listeners = new Set<Listener>();
/** The app's root listens and goes back to the sign-in screen. */
export function onSessionEnded(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
let ending = false;
/** The session is over on the server: clear it here and tell the app (once). */
export async function endSession(): Promise<void> {
  if (ending) return;
  ending = true;
  await remove(TOKEN_KEY);
  await remove(DEVICE_KEY);
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
  setTimeout(() => (ending = false), 2000);
}

// ── renewing ─────────────────────────────────────────────────────────
type Renewal = { token: string } | { ended: true } | { offline: true };
let inFlight: Promise<Renewal> | null = null;

async function post(path: string, body: object, token?: string): Promise<{ status: number; data: any }> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function deviceLabel(): string {
  const name = [Device.manufacturer, Device.modelName].filter(Boolean).join(" ");
  return `QChat · ${name || Platform.OS}`.slice(0, 120);
}

/** Trades a valid access token for a device key (once per sign-in). Best-effort. */
async function issueDeviceKey(token: string): Promise<void> {
  try {
    const { status, data } = await post("/api/v1/auth/device/key", { label: deviceLabel() }, token);
    if (status === 200 && typeof data?.device_key === "string") {
      await write(DEVICE_KEY, data.device_key);
      if (typeof data.access_token === "string" && data.access_token) await write(TOKEN_KEY, data.access_token);
    }
  } catch {
    // offline: tried again on the next start
  }
}

async function renew(current: string | null): Promise<Renewal> {
  try {
    const key = await read(DEVICE_KEY);
    if (key) {
      const { status, data } = await post("/api/v1/auth/device/refresh", { device_key: key });
      if (status === 200 && data?.access_token) {
        await write(TOKEN_KEY, data.access_token);
        return { token: data.access_token };
      }
      if (status === 401) return { ended: true };
      return { offline: true };
    }
    // signed in before device keys existed: renew with the token itself while it still works
    if (current) {
      const { status, data } = await post("/api/v1/auth/refresh", {}, current);
      if (status === 200 && data?.access_token) {
        await write(TOKEN_KEY, data.access_token);
        await issueDeviceKey(data.access_token);
        return { token: (await read(TOKEN_KEY)) || data.access_token };
      }
      if (status === 401) return { ended: true };
    }
    return { offline: true };
  } catch {
    return { offline: true };
  }
}

/** Renews now (one renewal at a time, however many requests ask). */
export function renewSession(): Promise<Renewal> {
  if (!inFlight) {
    inFlight = (async () => renew(await read(TOKEN_KEY)))().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

/** A token that is valid now, renewed first when it's close to running out. */
export async function getStoredToken(): Promise<string | null> {
  const token = await read(TOKEN_KEY);
  if (!token) return null;
  const exp = tokenExpiry(token);
  if (exp === null || exp - Date.now() > RENEW_BEFORE_MS) return token;

  const r = await renewSession();
  if ("token" in r) return r.token;
  if ("ended" in r) {
    await endSession();
    return null;
  }
  // offline: the old token if it still works; otherwise the requests fail as "no connection"
  return token;
}

/** A session just started (password, 2FA or Google/Microsoft). */
export async function setStoredToken(token: string): Promise<void> {
  await write(TOKEN_KEY, token);
  await remove(DEVICE_KEY);
  await issueDeviceKey(token);
}

/** On start: an account signed in before device keys gets one now. */
export async function ensureDeviceKey(): Promise<void> {
  const token = await read(TOKEN_KEY);
  if (!token || (await read(DEVICE_KEY))) return;
  const exp = tokenExpiry(token);
  if (exp !== null && exp <= Date.now()) return;
  await issueDeviceKey(token);
}

/** Signing out: the device key stops working on the server too. */
export async function removeStoredToken(): Promise<void> {
  const key = await read(DEVICE_KEY);
  if (key) {
    try {
      await post("/api/v1/auth/device/revoke", { device_key: key });
    } catch {
      // offline: the key is forgotten here and expires on its own
    }
  }
  await remove(TOKEN_KEY);
  await remove(DEVICE_KEY);
}
