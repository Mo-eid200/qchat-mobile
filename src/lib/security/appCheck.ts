import { Platform } from "react-native";

// =====================================================================
// Q-Shield App Check: proves to the server that a sign-in or sign-up
// comes from our genuine QChat app on a genuine device (Google Play
// Integrity). The token is bound to the form and the address through
// a hash, so the address itself never goes to Google.
//
// Everything here fails quietly: no token simply means no header, and
// the server never refuses a request just because the header is
// missing. iPhone (App Attest) comes with the Apple developer account.
//
// The Google Cloud project linked to the app in Play Console:
// EXPO_PUBLIC_PLAY_INTEGRITY_PROJECT (defaults to the app's Firebase project).
// =====================================================================

const PROJECT = process.env.EXPO_PUBLIC_PLAY_INTEGRITY_PROJECT || "977246440691";

type Native = {
  prepareIntegrityTokenProviderAsync(project: string): Promise<void>;
  requestIntegrityCheckAsync(requestHash: string): Promise<string>;
};

let native: Native | null | undefined;
let prepared: Promise<boolean> | null = null;

function lib(): Native | null {
  if (native !== undefined) return native;
  try {
    // Loaded lazily: an app binary built before this module was added has no
    // native side, and must keep working after an over-the-air update.
    native = Platform.OS === "android" ? (require("@expo/app-integrity") as Native) : null;
  } catch {
    native = null;
  }
  return native;
}

function prepare(force = false): Promise<boolean> {
  const m = lib();
  if (!m) return Promise.resolve(false);
  if (!prepared || force) {
    prepared = m
      .prepareIntegrityTokenProviderAsync(PROJECT)
      .then(() => true)
      .catch(() => {
        prepared = null;
        return false;
      });
  }
  return prepared;
}

/** Warm up once at launch so the first sign-in doesn't wait for Google. */
export function warmAppCheck() {
  void prepare();
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/** Headers proving this is the genuine app, or {} when that can't be shown. */
export async function appCheckHeaders(form: "login" | "signup", email: string): Promise<Record<string, string>> {
  const m = lib();
  if (!m) return {};
  try {
    if (!(await withTimeout(prepare(), 4000))) return {};
    const hash = sha256Hex(`qshield:${form}:${email.trim().toLowerCase()}`);
    let token: string | null = null;
    try {
      token = await withTimeout(m.requestIntegrityCheckAsync(hash), 6000);
    } catch (e: any) {
      // The provider expires after a while: prepare again and retry once.
      if (String(e?.code || e?.message || "").includes("PROVIDER_INVALID") && (await prepare(true))) {
        token = await withTimeout(m.requestIntegrityCheckAsync(hash), 6000);
      }
    }
    return token ? { "X-QShield-App": `android:${token}` } : {};
  } catch {
    return {};
  }
}

/* ── SHA-256 (hex), small and dependency-free ─────────────────────────── */

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8(s: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d < 0xe000) {
        c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
        i++;
      }
    }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}

export function sha256Hex(text: string): string {
  const msg = utf8(text);
  const len = msg.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(msg);
  buf[len] = 0x80;
  const bits = len * 8;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor(bits / 0x100000000));
  view.setUint32(total - 4, bits >>> 0);

  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, (x) => x.toString(16).padStart(8, "0")).join("");
}
