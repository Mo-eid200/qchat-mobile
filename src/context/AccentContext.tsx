import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";

// 🔧 4 ألوان منهم مأخوذة بالظبط من دوائر الخلفية المتحركة في شاشة
// الترحيب (AnimatedBackground.tsx) -- نفس هوية التطبيق البصرية، مش
// ألوان عشوائية. الباقي (أخضر/وردي/إنديجو) لتنوع أوسع، مختارين
// بوضوح عن أي لون تاني ليه معنى ثابت في التطبيق (البنفسجي بتاع
// Agents #a78bfa، الدهبي بتاع Star #f5c542، الأحمر بتاع Workspace
// #ef4444) عشان الاختيار مايتلخبطش بصريًا مع أي تصنيف تاني.
export const ACCENT_PRESETS = {
  blue: "#4a90e2", // نفس أزرق الدائرة الأولى في شاشة الترحيب
  sky: "#5aa9e6", // نفس الأزرق السماوي بتاع الدائرة الرابعة
  gold: "#d4af37", // نفس دهبي الدائرة التالتة (نفس لون زرار اللغة كمان)
  orange: "#E8734A", // نفس برتقالي الدائرة التانية (نفس لون البراند)
  green: "#22c55e",
  pink: "#ec4899",
  teal: "#14b8a6",
  indigo: "#6366f1",
} as const;

export type AccentKey = keyof typeof ACCENT_PRESETS;

const STORAGE_KEY = "qxt_accent_color";
const DEFAULT_ACCENT: AccentKey = "blue";

type AccentContextValue = {
  accentKey: AccentKey;
  accentColor: string;
  setAccentKey: (key: AccentKey) => void;
  ready: boolean;
};

const AccentContext = createContext<AccentContextValue | null>(null);

export function AccentProvider({ children }: { children: React.ReactNode }) {
  const [accentKey, setAccentKeyState] = useState<AccentKey>(DEFAULT_ACCENT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function init() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored && stored in ACCENT_PRESETS) {
          setAccentKeyState(stored as AccentKey);
        }
      } catch {
        // 🔧 لو القراءة فشلت، نفضل على الافتراضي (Blue) بأمان
      } finally {
        setReady(true);
      }
    }
    init();
  }, []);

  function setAccentKey(key: AccentKey) {
    setAccentKeyState(key);
    AsyncStorage.setItem(STORAGE_KEY, key).catch(() => {});
  }

  return (
    <AccentContext.Provider
      value={{ accentKey, accentColor: ACCENT_PRESETS[accentKey], setAccentKey, ready }}
    >
      {children}
    </AccentContext.Provider>
  );
}

export function useAccent(): AccentContextValue {
  const ctx = useContext(AccentContext);
  if (!ctx) throw new Error("useAccent must be used within AccentProvider");
  return ctx;
}
