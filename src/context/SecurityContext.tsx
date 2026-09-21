import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "qxt_biometric_lock_enabled";

type SecurityContextValue = {
  biometricLockEnabled: boolean;
  setBiometricLockEnabled: (v: boolean) => void;
  biometricAvailable: boolean;
};

const SecurityContext = createContext<SecurityContextValue | null>(null);

export function SecurityProvider({ children }: { children: React.ReactNode }) {
  const [biometricLockEnabled, setEnabledState] = useState(false);
  // 🔧 الجهاز فيه هاردوير بصمة/وجه أصلاً، وفيه بصمة/وجه متسجّلة عليه
  // فعليًا -- لو أي واحدة مش موجودة، مينفعش نفعّل القفل خالص.
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v !== null) setEnabledState(v === "true");
    });

    (async () => {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(hasHardware && isEnrolled);
    })();
  }, []);

  function setBiometricLockEnabled(v: boolean) {
    setEnabledState(v);
    AsyncStorage.setItem(STORAGE_KEY, String(v));
  }

  return (
    <SecurityContext.Provider value={{ biometricLockEnabled, setBiometricLockEnabled, biometricAvailable }}>
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity(): SecurityContextValue {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error("useSecurity must be used within SecurityProvider");
  return ctx;
}
