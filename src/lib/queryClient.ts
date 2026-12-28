import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import { AppState, type AppStateStatus } from "react-native";

// 🔧 نفس فكرة الموقع بالظبط -- staleTime 60 ثانية افتراضي (البيانات
// تفضل "طازة" لدقيقة، مفيش إعادة جلب زيادة عن اللزوم)، مع retry
// محدود عشان مانستهلكش وقت لو فيه مشكلة اتصال حقيقية.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (count, error: any) => error?.status !== 401 && count < 1,
    },
  },
});

// Coming back to the app counts as "focus" (like returning to a browser tab):
// stale lists, usage and settings refresh instead of showing what was left.
focusManager.setEventListener((setFocused) => {
  const sub = AppState.addEventListener("change", (s: AppStateStatus) => setFocused(s === "active"));
  return () => sub.remove();
});
onlineManager.setOnline(true);
