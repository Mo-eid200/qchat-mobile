// =====================================================================
// Google Play purchases (Android store builds): plans are Play
// subscriptions, Q-Power add-ons are one-time products. Product ids follow
// the server's ids — plan 3 is "qchat_plan_3" (base plans "monthly" /
// "yearly"), pack 2 is "qchat_addon_2" — and prices are what Play Console
// sets. Every purchase is checked and granted by the server
// (/billing/google/verify) before the app finishes it with Google.
//
// expo-iap is loaded lazily: builds made before it was added don't have its
// native part, and must keep working (purchases just stay off there).
// =====================================================================
import { requireOptionalNativeModule } from "expo";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { apiRequest } from "./api/client";

export type PurchaseMode = "web" | "google" | "off";

const PLAN_PREFIX = "qchat_plan_";
const ADDON_PREFIX = "qchat_addon_";

/** Can this install sell through Google Play at all? */
export function playBillingAvailable(): boolean {
  if (Platform.OS !== "android") return false;
  try {
    return !!requireOptionalNativeModule("ExpoIap");
  } catch {
    return false;
  }
}

/**
 * How this install sells plans and add-ons:
 * - an explicit EXPO_PUBLIC_IN_APP_PURCHASES wins ("web" | "google" | "off");
 * - development: the website checkout;
 * - Android release with Play billing in the build: Google Play;
 * - otherwise (older store builds, iOS until App Store purchases): off —
 *   a store app may not take payment for digital goods outside the store.
 */
export function resolvePurchaseMode(): PurchaseMode {
  const env = process.env.EXPO_PUBLIC_IN_APP_PURCHASES;
  if (env === "web" || env === "google" || env === "off") return env;
  const extra = (Constants.expoConfig?.extra ?? {}) as { purchases?: string };
  if (__DEV__) return "web";
  if (extra.purchases === "google" && playBillingAvailable()) return "google";
  return "off";
}

// ── server ──────────────────────────────────────────────────────────────────

type GoogleConfig = { enabled: boolean; account_tag: string };
let configCache: GoogleConfig | null = null;

async function getConfig(): Promise<GoogleConfig> {
  if (configCache) return configCache;
  configCache = await apiRequest<GoogleConfig>("/api/v1/billing/google/config");
  return configCache;
}

export type VerifyResult = { status: "active" | "credited" | "pending" | "on_hold" | "ended"; units?: number; plan_id?: number };

async function verifyOnServer(kind: "subscription" | "addon", productId: string, token: string): Promise<VerifyResult> {
  return apiRequest<VerifyResult>("/api/v1/billing/google/verify", {
    method: "POST",
    body: { kind, product_id: productId, purchase_token: token },
  });
}

// ── store connection ───────────────────────────────────────────────────────

let iap: typeof import("expo-iap") | null = null;
let connected = false;
let listenersReady = false;

type Waiter = { sku: string; resolve: (r: VerifyResult) => void; reject: (e: Error) => void };
let waiter: Waiter | null = null;
let onGranted: (() => void) | null = null;

function lib(): typeof import("expo-iap") {
  if (!iap) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    iap = require("expo-iap") as typeof import("expo-iap");
  }
  return iap;
}

export class StoreError extends Error {
  code: "cancelled" | "unavailable" | "failed" | "pending";
  constructor(code: StoreError["code"], message = "") {
    super(message || code);
    this.code = code;
  }
}

/** Grant a purchase on the server, then finish it with Google. */
async function settle(purchase: any): Promise<VerifyResult | null> {
  const productId: string = purchase?.productId ?? "";
  const token: string = purchase?.purchaseToken ?? "";
  if (!token || (!productId.startsWith(PLAN_PREFIX) && !productId.startsWith(ADDON_PREFIX))) return null;
  if (purchase?.purchaseState === "pending") return { status: "pending" };
  const kind = productId.startsWith(PLAN_PREFIX) ? "subscription" : "addon";
  const result = await verifyOnServer(kind, productId, token);
  if (result.status === "pending") return result;
  try {
    await lib().finishTransaction({ purchase, isConsumable: kind === "addon" });
  } catch {
    // the server already acknowledged / consumed it with Google
  }
  onGranted?.();
  return result;
}

/** Connect to Google Play once, and handle purchases as they arrive. */
export async function connectStore(refresh?: () => void): Promise<void> {
  if (refresh) onGranted = refresh;
  if (!playBillingAvailable()) throw new StoreError("unavailable");
  const m = lib();
  if (!listenersReady) {
    listenersReady = true;
    m.purchaseUpdatedListener(async (purchase: any) => {
      const w = waiter && waiter.sku === purchase?.productId ? waiter : null;
      try {
        const result = await settle(purchase);
        if (w && result) {
          waiter = null;
          w.resolve(result);
        }
      } catch (e: any) {
        if (w) {
          waiter = null;
          w.reject(new StoreError("failed", e?.message));
        }
      }
    });
    m.purchaseErrorListener((error: any) => {
      const w = waiter;
      if (!w) return;
      waiter = null;
      const code = String(error?.code ?? "").toLowerCase();
      w.reject(new StoreError(code.includes("cancel") ? "cancelled" : "failed", error?.message));
    });
  }
  if (!connected) {
    try {
      connected = !!(await m.initConnection());
    } catch (e: any) {
      throw new StoreError("unavailable", e?.message);
    }
    if (!connected) throw new StoreError("unavailable");
  }
}

/**
 * Purchases Google still holds unfinished (the app closed mid-purchase, a
 * payment that cleared later, a renewal): grant and finish them now.
 */
export async function finishWaitingPurchases(): Promise<void> {
  try {
    const list = await lib().getAvailablePurchases();
    for (const p of (list ?? []) as any[]) {
      const isSub = String(p?.productId ?? "").startsWith(PLAN_PREFIX);
      if (isSub && p?.isAcknowledgedAndroid) continue;
      await settle(p).catch(() => {});
    }
  } catch {
    // nothing waiting, or Play unreachable: tried again next time
  }
}

// ── products ────────────────────────────────────────────────────────────────

type Offer = { price: string; offerToken: string };
export type PlanPrices = Record<number, { monthly?: Offer; yearly?: Offer }>;
export type PackPrices = Record<number, string>;

export async function loadPlanPrices(planIds: number[]): Promise<PlanPrices> {
  if (!planIds.length) return {};
  const products = ((await lib().fetchProducts({ skus: planIds.map((id) => `${PLAN_PREFIX}${id}`), type: "subs" })) ?? []) as any[];
  const out: PlanPrices = {};
  for (const p of products) {
    const id = Number(String(p.id).slice(PLAN_PREFIX.length));
    if (!Number.isFinite(id)) continue;
    for (const o of (p.subscriptionOffers ?? []) as any[]) {
      // the base plan itself (no introductory offer id)
      const base = String(o.basePlanIdAndroid ?? "").toLowerCase();
      if (!o.offerTokenAndroid || !base) continue;
      const cycle = base.includes("year") || base.includes("annual") ? "yearly" : "monthly";
      const entry = (out[id] ??= {});
      if (!entry[cycle] || !String(o.id ?? "").includes("-")) {
        entry[cycle] = { price: o.displayPrice, offerToken: o.offerTokenAndroid };
      }
    }
  }
  return out;
}

export async function loadPackPrices(packIds: number[]): Promise<PackPrices> {
  if (!packIds.length) return {};
  const products = ((await lib().fetchProducts({ skus: packIds.map((id) => `${ADDON_PREFIX}${id}`), type: "in-app" })) ?? []) as any[];
  const out: PackPrices = {};
  for (const p of products) {
    const id = Number(String(p.id).slice(ADDON_PREFIX.length));
    if (Number.isFinite(id) && p.displayPrice) out[id] = p.displayPrice;
  }
  return out;
}

// ── buying ──────────────────────────────────────────────────────────────────

function waitFor(sku: string): Promise<VerifyResult> {
  return new Promise((resolve, reject) => {
    waiter = { sku, resolve, reject };
  });
}

export async function buyPlan(planId: number, offer: Offer, upgradeFromCheaper: boolean): Promise<VerifyResult> {
  const sku = `${PLAN_PREFIX}${planId}`;
  const { account_tag } = await getConfig();
  // already on a Play plan: change it (Google prorates) instead of a second subscription
  let current: any = null;
  try {
    const held = ((await lib().getAvailablePurchases()) ?? []) as any[];
    current = held.find((p) => String(p?.productId ?? "").startsWith(PLAN_PREFIX)) ?? null;
  } catch {}
  const done = waitFor(sku);
  await lib().requestPurchase({
    type: "subs",
    request: {
      google: {
        skus: [sku],
        subscriptionOffers: [{ sku, offerToken: offer.offerToken }],
        obfuscatedAccountId: account_tag,
        ...(current
          ? {
              purchaseToken: current.purchaseToken,
              subscriptionProductReplacementParams: {
                oldProductId: current.productId,
                replacementMode: upgradeFromCheaper ? "with-time-proration" : "deferred",
              },
            }
          : {}),
      },
    },
  });
  return done;
}

export async function buyPack(packId: number): Promise<VerifyResult> {
  const sku = `${ADDON_PREFIX}${packId}`;
  const { account_tag } = await getConfig();
  const done = waitFor(sku);
  await lib().requestPurchase({
    type: "in-app",
    request: { google: { skus: [sku], obfuscatedAccountId: account_tag } },
  });
  return done;
}

/** Google Play's own subscription page (cancel, payment method). */
export async function openPlaySubscriptions(): Promise<void> {
  try {
    await lib().deepLinkToSubscriptions({});
  } catch {}
}
