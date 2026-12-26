import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { getStoredToken } from "../lib/api/authStorage";
import { registerPushToken } from "../lib/api/pushToken";
import { isPushCapableEnvironment, registerForPushNotificationsAsync } from "../lib/pushNotifications";
import { useSound } from "../context/SoundContext";
import { playNotificationSound } from "../lib/sounds";

// 🔧 مفيش أي import ثابت لـ expo-notifications هنا خالص -- حتى نوع
// EventSubscription اتشال (any بدلها) عشان محدش يجبر الملف يحمّل
// المكتبة ثابتة وقت الفتح.
export function usePushNotifications() {
  const queryClient = useQueryClient();
  const { soundsEnabled } = useSound();
  const receivedListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    if (!isPushCapableEnvironment()) {
      console.log("[push] hook skipped entirely -- not push-capable (Expo Go)");
      return;
    }

    let mounted = true;

    // ask for notifications only once the chat is on screen and settled —
    // a system prompt during the sign-in → chat transition froze the page
    const start = async () => {
      await new Promise((r) => setTimeout(r, 2500));
      if (!mounted) return;
      if (AppState.currentState !== "active") {
        await new Promise<void>((resolve) => {
          const sub = AppState.addEventListener("change", (st) => {
            if (st === "active") {
              sub.remove();
              resolve();
            }
          });
        });
        await new Promise((r) => setTimeout(r, 800));
      }
      if (!mounted) return;
      const pushToken = await registerForPushNotificationsAsync();
      if (!pushToken || !mounted) return;

      const authToken = await getStoredToken();
      if (!authToken) return;

      await registerPushToken(authToken, pushToken);

      // 🔧 Dynamic import هنا كمان -- نفس السبب بالظبط.
      const Notifications = await import("expo-notifications");
      if (!mounted) return;

      receivedListener.current = Notifications.addNotificationReceivedListener(() => {
        console.log("[push] notification received while app open");
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
        playNotificationSound(soundsEnabled);
      });

      responseListener.current = Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("[push] notification tapped:", response.notification.request.content.data);
      });
    };
    start().catch(() => {});

    return () => {
      mounted = false;
      receivedListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [queryClient, soundsEnabled]);
}
