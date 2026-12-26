import { useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import AddOnsSheet from "../components/billing/AddOnsSheet";
import PlansSheet, { type PlanChoice, type PlansKind } from "../components/billing/PlansSheet";
import { useBootstrapQuery } from "../hooks/useBootstrapQuery";
import { useTranslation } from "../i18n/useTranslation";
import { getStoredToken } from "../lib/api/authStorage";
import {
  APP_BILLING_RETURN,
  createAddonCheckout,
  createCheckout,
  isFreePlanName,
  requestWorkspaceUpgrade,
  type AddonPack,
} from "../lib/api/billing";
import { createWorkspace } from "../lib/api/workspaces";
import {
  buyPack as playBuyPack,
  buyPlan as playBuyPlan,
  connectStore,
  finishWaitingPurchases,
  loadPackPrices,
  loadPlanPrices,
  openPlaySubscriptions,
  resolvePurchaseMode,
  StoreError,
  type PackPrices,
  type PlanPrices,
} from "../lib/playBilling";
import { getAddonPacks, getPlans } from "../lib/api/billing";
import { useWorkspace } from "./WorkspaceContext";

// =====================================================================
// Plans, upgrades and Q-Power add-ons, anywhere in the app: the limit card,
// Settings and the usage line all call openPlans() / openAddOns(). Payment
// runs in a secure in-app browser sheet (the same provider and checkout as
// the website) that closes by itself when payment is done; the plan and
// balance then refresh.
// =====================================================================

type BillingValue = {
  openPlans: (kind?: PlansKind) => void;
  openAddOns: () => void;
  /** add-ons top up a paid plan: offered only when the active space has one */
  canBuyAddOns: boolean;
  /** false where this install can't sell (then upgrade buttons stay hidden) */
  canPurchase: boolean;
  /** Google Play's subscription page, for plans billed through Play */
  manageInStore: (() => void) | null;
};

const BillingContext = createContext<BillingValue | null>(null);

// How this install sells (see resolvePurchaseMode): the website checkout in
// development, Google Play in Android store builds that include it, and
// nothing in older store builds or on iOS for now — a store app may not take
// payment for digital goods outside the store. A plan bought anywhere works
// everywhere.
export const PURCHASE_MODE = resolvePurchaseMode();
export const PURCHASES_IN_APP = PURCHASE_MODE !== "off";

export function BillingProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const { activeWorkspace } = useWorkspace();
  const bootstrap = useBootstrapQuery();

  const [plansOpen, setPlansOpen] = useState(false);
  const [plansKind, setPlansKind] = useState<PlansKind>("personal");
  const [addOnsOpen, setAddOnsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyPack, setBusyPack] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const google = PURCHASE_MODE === "google";
  const [planPrices, setPlanPrices] = useState<PlanPrices>({});
  const [packPrices, setPackPrices] = useState<PackPrices>({});
  const [storeLoading, setStoreLoading] = useState(false);

  const activeWs = bootstrap.data?.workspaces.find((w) => w.id === activeWorkspace?.id) ?? null;
  const canBuyAddOns = activeWorkspace
    ? !!activeWs && !isFreePlanName(activeWs.planName)
    : !!bootstrap.data?.subscription?.hasSubscription && !isFreePlanName(bootstrap.data?.subscription?.planName);

  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["bootstrap"] });
    qc.invalidateQueries({ queryKey: ["workspaces"] });
  }, [qc]);

  // Google Play: connect once signed in, and grant anything left unfinished
  // (closed mid-purchase, a payment that cleared later)
  useEffect(() => {
    if (!google || !bootstrap.data) return;
    connectStore(refresh)
      .then(() => finishWaitingPurchases())
      .catch(() => {});
  }, [google, !!bootstrap.data, refresh]);

  async function loadStorePrices(what: "plans" | "packs") {
    setStoreLoading(true);
    try {
      await connectStore(refresh);
      if (what === "plans") {
        const plans = await getPlans();
        setPlanPrices(await loadPlanPrices(plans.filter((p) => p.plan_type === "personal").map((p) => p.id)));
      } else {
        const packs = await getAddonPacks();
        setPackPrices(await loadPackPrices(packs.map((p) => p.id)));
      }
    } catch (e: any) {
      setError(e instanceof StoreError && e.code === "unavailable" ? t("billing_play_unavailable") : e?.message || t("error_generic"));
    } finally {
      setStoreLoading(false);
    }
  }

  function storeProblem(e: any) {
    if (e instanceof StoreError && e.code === "cancelled") return;
    if (e instanceof StoreError && e.code === "unavailable") return setError(t("billing_play_unavailable"));
    setError(e?.message || t("error_generic"));
  }

  /** opens the provider's checkout; true when the app got "success" back */
  async function pay(url: string): Promise<"success" | "cancelled" | "closed"> {
    const result = await WebBrowser.openAuthSessionAsync(url, APP_BILLING_RETURN);
    if (result.type === "success" && result.url) {
      const status = String(Linking.parse(result.url).queryParams?.status ?? "");
      return status.includes("success") ? "success" : "cancelled";
    }
    return "closed";
  }

  async function choosePlan(choice: PlanChoice) {
    setBusy(true);
    setError(null);
    if (google) {
      try {
        const offer = planPrices[choice.plan.id]?.[choice.cycle];
        if (!offer) throw new Error(t("billing_play_unavailable"));
        const currentPrice = bootstrap.data?.subscription?.planId
          ? (await getPlans()).find((p) => p.id === bootstrap.data?.subscription?.planId)?.monthly_price ?? 0
          : 0;
        const result = await playBuyPlan(choice.plan.id, offer, (choice.plan.monthly_price ?? 0) >= (currentPrice ?? 0));
        refresh();
        setPlansOpen(false);
        if (result.status === "pending") Alert.alert(t("plans_title"), t("billing_play_pending"));
        else Alert.alert(t("plans_success_title"), t("plans_success_body"));
      } catch (e: any) {
        storeProblem(e);
      } finally {
        setBusy(false);
      }
      return;
    }
    try {
      let workspaceId = choice.workspaceId ?? null;
      if (choice.kind === "workspace" && !workspaceId && choice.newWorkspaceName) {
        const token = await getStoredToken();
        const created = token ? await createWorkspace(token, choice.newWorkspaceName) : null;
        if (!created) throw new Error(t("error_generic"));
        workspaceId = created.id;
        refresh();
      }
      const res = await createCheckout(choice.plan.id, choice.cycle, choice.kind === "workspace" ? "workspace" : "user", workspaceId);
      if (res.scheduled || !res.checkout_url) {
        setPlansOpen(false);
        refresh();
        Alert.alert(t("plans_scheduled_title"), res.message || "");
        return;
      }
      const outcome = await pay(res.checkout_url);
      refresh();
      if (outcome === "success") {
        setPlansOpen(false);
        Alert.alert(t("plans_success_title"), t("plans_success_body"));
      }
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  async function askAdmin(workspaceId: string) {
    setBusy(true);
    try {
      await requestWorkspaceUpgrade(workspaceId, "plan");
      Alert.alert(t("plans_ask_admin"), t("plans_asked"));
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  }

  async function buyPack(pack: AddonPack) {
    setBusyPack(pack.id);
    setError(null);
    if (google) {
      try {
        const result = await playBuyPack(pack.id);
        refresh();
        setAddOnsOpen(false);
        Alert.alert(t("addons_title"), result.status === "pending" ? t("billing_play_pending") : t("addons_success"));
      } catch (e: any) {
        storeProblem(e);
      } finally {
        setBusyPack(null);
      }
      return;
    }
    try {
      const target = activeWorkspace ? "workspace" : "user";
      const res = await createAddonCheckout(pack.id, target, activeWorkspace?.id ?? null);
      const outcome = await pay(res.checkout_url);
      refresh();
      if (outcome === "success") {
        setAddOnsOpen(false);
        Alert.alert(t("addons_title"), t("addons_success"));
      }
    } catch (e: any) {
      setError(e?.message || t("error_generic"));
    } finally {
      setBusyPack(null);
    }
  }

  // Google Play sells personal plans and personal add-ons; workspaces are
  // bought on the website by their admins
  const storeBlocksSpace = google && !!activeWorkspace;

  const value = useMemo<BillingValue>(
    () => ({
      openPlans: (kind) => {
        if (!PURCHASES_IN_APP) return Alert.alert(t("limit_upgrade"), t("billing_store_note"));
        if (google && (kind === "workspace" || (!kind && activeWorkspace))) return Alert.alert(t("limit_upgrade"), t("billing_play_workspace"));
        setError(null);
        setPlansKind(google ? "personal" : kind ?? (activeWorkspace ? "workspace" : "personal"));
        setPlansOpen(true);
        if (google) loadStorePrices("plans");
      },
      openAddOns: () => {
        if (!PURCHASES_IN_APP) return Alert.alert(t("addons_title"), t("billing_store_note"));
        if (storeBlocksSpace) return Alert.alert(t("addons_title"), t("billing_play_workspace"));
        setError(null);
        setAddOnsOpen(true);
        if (google) loadStorePrices("packs");
      },
      canBuyAddOns: canBuyAddOns && PURCHASES_IN_APP && !storeBlocksSpace,
      canPurchase: PURCHASES_IN_APP && !storeBlocksSpace,
      manageInStore: google ? () => openPlaySubscriptions() : null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeWorkspace, canBuyAddOns, t, storeBlocksSpace]
  );

  return (
    <BillingContext.Provider value={value}>
      {children}
      <PlansSheet
        visible={plansOpen}
        initialKind={plansKind}
        busy={busy}
        error={error}
        onClose={() => setPlansOpen(false)}
        onChoose={choosePlan}
        onAskAdmin={askAdmin}
        store={google ? { prices: planPrices, loading: storeLoading } : undefined}
      />
      <AddOnsSheet
        visible={addOnsOpen}
        busyId={busyPack}
        error={error}
        onClose={() => setAddOnsOpen(false)}
        onBuy={buyPack}
        store={google ? { prices: packPrices, loading: storeLoading } : undefined}
      />
    </BillingContext.Provider>
  );
}

export function useBilling(): BillingValue {
  const ctx = useContext(BillingContext);
  if (!ctx) throw new Error("useBilling must be used within BillingProvider");
  return ctx;
}
