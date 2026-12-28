import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

// =====================================================================
// App lock: the app opens only after the fingerprint, the face, or the
// phone's own screen lock (PIN/pattern) — whatever the phone has set up.
// Turning it on or off asks for it first, so nobody holding an unlocked
// phone can quietly switch it off.
// =====================================================================

const ENABLED_KEY = "qxt_biometric_lock_enabled";
const AFTER_KEY = "qxt_lock_after_ms";

/** how long the app may stay in the background before it asks again */
export const LOCK_AFTER_CHOICES = [0, 60_000, 15 * 60_000] as const;
export type LockAfter = (typeof LOCK_AFTER_CHOICES)[number];

export type UnlockKind = "face" | "fingerprint" | "iris" | "passcode";

type SecurityContextValue = {
  /** the saved choice has been read (the lock knows whether to cover the app) */
  ready: boolean;
  biometricLockEnabled: boolean;
  /** asks for the fingerprint/face first; resolves to whether it changed */
  setBiometricLockEnabled: (v: boolean, prompt: string) => Promise<boolean>;
  /** the phone can lock the app: a fingerprint, a face, or at least a screen lock */
  biometricAvailable: boolean;
  /** what the phone will ask for, to name it in the app */
  unlockKind: UnlockKind;
  lockAfterMs: LockAfter;
  setLockAfterMs: (v: LockAfter) => void;
  /** the system sheet is up: the app's own away/back events are not a "leave" */
  authenticating: React.MutableRefObject<boolean>;
  authenticate: (prompt: string) => Promise<boolean>;
};

const SecurityContext = createContext<SecurityContextValue | null>(null);

async function readCapability(): Promise<{ available: boolean; kind: UnlockKind }> {
  try {
    const [hasHardware, level, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.getEnrolledLevelAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const biometric = level === LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG || level === LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK;
    const kind: UnlockKind = !biometric
      ? "passcode"
      : types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)
        ? "face"
        : types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
          ? "fingerprint"
          : types.includes(LocalAuthentication.AuthenticationType.IRIS)
            ? "iris"
            : "passcode";
    // a phone with no fingerprint or face can still lock with its PIN or pattern
    const available = level !== LocalAuthentication.SecurityLevel.NONE && (hasHardware || level === LocalAuthentication.SecurityLevel.SECRET);
    return { available, kind };
  } catch {
    return { available: false, kind: "passcode" };
  }
}

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(false);
  const [unlockKind, setUnlockKind] = useState<UnlockKind>("fingerprint");
  const [lockAfterMs, setLockAfterState] = useState<LockAfter>(60_000);
  const authenticating = useRef(false);

  const refreshCapability = useCallback(async () => {
    const c = await readCapability();
    setAvailable(c.available);
    setUnlockKind(c.kind);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [v, after] = await Promise.all([AsyncStorage.getItem(ENABLED_KEY), AsyncStorage.getItem(AFTER_KEY)]);
        if (v !== null) setEnabled(v === "true");
        const n = Number(after);
        if (after !== null && (LOCK_AFTER_CHOICES as readonly number[]).includes(n)) setLockAfterState(n as LockAfter);
      } catch {}
      await refreshCapability();
      setReady(true);
    })();
    // a fingerprint added or removed in the phone's settings while away
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active" && !authenticating.current) refreshCapability();
    });
    return () => sub.remove();
  }, [refreshCapability]);

  const authenticate = useCallback(async (prompt: string) => {
    if (authenticating.current) return false;
    authenticating.current = true;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: prompt,
        disableDeviceFallback: false,
      });
      return result.success;
    } catch {
      return false;
    } finally {
      // the system sheet's own "back to the app" event comes just after
      setTimeout(() => (authenticating.current = false), 600);
    }
  }, []);

  const setBiometricLockEnabled = useCallback(
    async (v: boolean, prompt: string) => {
      if (v === enabled) return true;
      if (v && !available) return false;
      const ok = await authenticate(prompt);
      if (!ok) return false;
      setEnabled(v);
      AsyncStorage.setItem(ENABLED_KEY, String(v)).catch(() => {});
      return true;
    },
    [enabled, available, authenticate]
  );

  const setLockAfterMs = useCallback((v: LockAfter) => {
    setLockAfterState(v);
    AsyncStorage.setItem(AFTER_KEY, String(v)).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      ready,
      biometricLockEnabled: enabled,
      setBiometricLockEnabled,
      biometricAvailable: available,
      unlockKind,
      lockAfterMs,
      setLockAfterMs,
      authenticating,
      authenticate,
    }),
    [ready, enabled, setBiometricLockEnabled, available, unlockKind, lockAfterMs, setLockAfterMs, authenticate]
  );

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
}

export function useSecurity(): SecurityContextValue {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error("useSecurity must be used within SecurityProvider");
  return ctx;
}
