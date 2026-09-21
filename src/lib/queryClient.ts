import { QueryClient } from "@tanstack/react-query";

// 🔧 نفس فكرة الموقع بالظبط -- staleTime 60 ثانية افتراضي (البيانات
// تفضل "طازة" لدقيقة، مفيش إعادة جلب زيادة عن اللزوم)، مع retry
// محدود عشان مانستهلكش وقت لو فيه مشكلة اتصال حقيقية.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});
