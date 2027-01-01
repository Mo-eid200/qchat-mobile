import AsyncStorage from "@react-native-async-storage/async-storage";
import { setUiLanguage } from "../lib/api/client";
import * as Localization from "expo-localization";
import { createContext, useContext, useEffect, useState } from "react";

// Same 9-language set already established on the web (openqcore-web).
export const LANGUAGES = [
  { code: "en", label: "English", native: "English" },
  { code: "ar", label: "Arabic", native: "العربية" },
  { code: "sq", label: "Albanian", native: "Shqip" },
  { code: "fr", label: "French", native: "Français" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "it", label: "Italian", native: "Italiano" },
  { code: "tr", label: "Turkish", native: "Türkçe" },
  { code: "pt", label: "Portuguese", native: "Português" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

const STORAGE_KEY = "qxt_language";
const DEFAULT_LANG: LangCode = "en";

type LanguageContextValue = {
  language: LangCode;
  setLanguage: (code: LangCode) => void;
  ready: boolean;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

function detectDeviceLanguage(): LangCode {
  const deviceLocales = Localization.getLocales();
  for (const locale of deviceLocales) {
    const match = LANGUAGES.find((l) => l.code === locale.languageCode);
    if (match) return match.code;
  }
  // 🔧 Device language not in our supported list -- default to English.
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LangCode>(DEFAULT_LANG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored && LANGUAGES.some((l) => l.code === stored)) {
          setLanguageState(stored as LangCode);
        } else {
          setLanguageState(detectDeviceLanguage());
        }
      } catch {
        setLanguageState(detectDeviceLanguage());
      } finally {
        setReady(true);
      }
    }
    init();
  }, []);

  // requests (and the reply's status lines) follow the app's language
  useEffect(() => {
    setUiLanguage(language);
  }, [language]);

  function setLanguage(code: LangCode) {
    setLanguageState(code);
    AsyncStorage.setItem(STORAGE_KEY, code).catch(() => {});
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, ready }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}