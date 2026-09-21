import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "qxt_sounds_enabled";

type SoundContextValue = {
  soundsEnabled: boolean;
  setSoundsEnabled: (v: boolean) => void;
};

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [soundsEnabled, setSoundsEnabledState] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => {
      if (v !== null) setSoundsEnabledState(v === "true");
    });
  }, []);

  function setSoundsEnabled(v: boolean) {
    setSoundsEnabledState(v);
    AsyncStorage.setItem(STORAGE_KEY, String(v));
  }

  return (
    <SoundContext.Provider value={{ soundsEnabled, setSoundsEnabled }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error("useSound must be used within SoundProvider");
  return ctx;
}
