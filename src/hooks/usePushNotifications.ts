import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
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

    (async () => {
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
    })();

    return () => {
      mounted = false;
      receivedListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [queryClient, soundsEnabled]);
}
