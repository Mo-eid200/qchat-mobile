import { useRouter } from "expo-router";
import { useEffect } from "react";
import { useBilling } from "../context/BillingContext";
import { useViewer } from "../context/ViewerContext";
import { isPushCapableEnvironment } from "../lib/pushNotifications";

// Tapping a notification opens the right place inside the app:
// billing / plan notices open the plans screen, a web link opens in the
// in-app viewer, anything else opens the chat. Works when the app was
// closed too (the notification that launched it is handled once).
export default function NotificationTapHandler() {
  const router = useRouter();
  const { openPlans } = useBilling();
  const viewer = useViewer();

  useEffect(() => {
    if (!isPushCapableEnvironment()) return;
    let sub: { remove: () => void } | null = null;
    let cancelled = false;

    const handle = (data: any) => {
      const link = typeof data?.link === "string" ? data.link : "";
      const category = String(data?.category || "");
      // "Quark replied": open that chat
      if (data?.session_id) {
        router.navigate({ pathname: "/chat", params: { session: String(data.session_id) } });
        return;
      }
      router.navigate("/chat");
      if (/billing|plan|wallet|q-?power/i.test(link) || category === "billing") {
        setTimeout(() => openPlans(), 400);
      } else if (/^https?:\/\//i.test(link)) {
        setTimeout(() => viewer.openWeb(link), 400);
      }
    };

    (async () => {
      const Notifications = await import("expo-notifications");
      if (cancelled) return;
      const last = await Notifications.getLastNotificationResponseAsync();
      if (last && !cancelled) {
        handle(last.notification.request.content.data);
        Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
      }
      sub = Notifications.addNotificationResponseReceivedListener((r) => handle(r.notification.request.content.data));
    })().catch(() => {});

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [router, openPlans, viewer]);

  return null;
}
