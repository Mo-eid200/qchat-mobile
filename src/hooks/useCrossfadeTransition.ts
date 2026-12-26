import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

// 🔧 نمط الانتقال الموحّد لكل تنقل داخل التطبيق (ترحيب↔شات، شات↔شات
// تاني، شخصي↔Workspace، إلخ) -- مدة وeasing وحجم scale واحد للجميع،
// عشان الإحساس يفضل متسق مهما كان مكان الاستخدام. أي تعديل مستقبلي
// (تسريع الحركة مثلاً) بيحصل هنا مرة واحدة بس.
const DEFAULT_DURATION = 950;

export function useCrossfadeTransition(active: boolean, duration = DEFAULT_DURATION) {
  const progress = useSharedValue(active ? 1 : 0);

  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, {
      duration,
      easing: Easing.inOut(Easing.cubic),
    });
    // safety net: if Android paused the app mid-fade, land on the end state
    const timer = setTimeout(() => {
      progress.value = activeRef.current ? 1 : 0;
    }, duration + 400);
    return () => clearTimeout(timer);
  }, [active]);

  // back from the background (or a system prompt): never stay half-faded
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") progress.value = activeRef.current ? 1 : 0;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔧 الشاشة اللي بنطلع منها -- بتتلاشى وتصغّر شوية (إحساس ابتعاد).
  const fromStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ scale: 1 - progress.value * 0.08 }],
  }));

  // 🔧 الشاشة اللي بندخلها -- بتظهر وتكبر لحجمها الطبيعي (إحساس قرب).
  const toStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.97 + progress.value * 0.03 }],
  }));

  return { progress, fromStyle, toStyle };
}
