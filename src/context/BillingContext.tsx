import { useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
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
};

const BillingContext = createContext<BillingValue | null>(null);

// Store builds (Google Play / App Store) set EXPO_PUBLIC_IN_APP_PURCHASES=off:
// no checkout inside the app, as the stores require for digital goods paid
// outside their billing. The plan and balance a person already has still
// work and show everywhere; buying happens on the website.
export const PURCHASES_IN_APP = process.env.EXPO_PUBLIC_IN_APP_PURCHASES !== "off";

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

  const activeWs = bootstrap.data?.workspaces.find((w) => w.id === activeWorkspace?.id) ?? null;
  const canBuyAddOns = activeWorkspace
    ? !!activeWs && !isFreePlanName(activeWs.planName)
    : !!bootstrap.data?.subscription?.hasSubscription && !isFreePlanName(bootstrap.data?.subscription?.planName);

  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["bootstrap"] });
    qc.invalidateQueries({ queryKey: ["workspaces"] });
  }, [qc]);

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

  const value = useMemo<BillingValue>(
    () => ({
      openPlans: (kind) => {
        if (!PURCHASES_IN_APP) return Alert.alert(t("limit_upgrade"), t("billing_store_note"));
        setError(null);
        setPlansKind(kind ?? (activeWorkspace ? "workspace" : "personal"));
        setPlansOpen(true);
      },
      openAddOns: () => {
        if (!PURCHASES_IN_APP) return Alert.alert(t("addons_title"), t("billing_store_note"));
        setError(null);
        setAddOnsOpen(true);
      },
      canBuyAddOns: canBuyAddOns && PURCHASES_IN_APP,
    }),
    [activeWorkspace, canBuyAddOns, t]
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
      />
      <AddOnsSheet visible={addOnsOpen} busyId={busyPack} error={error} onClose={() => setAddOnsOpen(false)} onBuy={buyPack} />
    </BillingContext.Provider>
  );
}

export function useBilling(): BillingValue {
  const ctx = useContext(BillingContext);
  if (!ctx) throw new Error("useBilling must be used within BillingProvider");
  return ctx;
}
