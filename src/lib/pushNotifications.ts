import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

// 🔧 مجرد استيراد expo-notifications بشكل ثابت (import عادي) بيكسر
// Expo Go على أندرويد -- المكتبة نفسها بترمي error لحظة التحميل، مش
// بس وقت الاستخدام. الحل: Dynamic Import (await import(...)) بعد ما
// نتأكد من البيئة الأول، عشان المكتبة متتحمّلش أصلاً في Expo Go.
export function isPushCapableEnvironment(): boolean {
  const inExpoGo = Constants.appOwnership === "expo";
  return Device.isDevice && !inExpoGo;
}

async function ensureAndroidChannel(Notifications: typeof import("expo-notifications")) {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync("default", {
    name: "Default",
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 200, 100, 200],
  });
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!isPushCapableEnvironment()) {
    console.log("[push] skipped -- not a push-capable environment (Expo Go or simulator)");
    return null;
  }

  const Notifications = await import("expo-notifications");

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  await ensureAndroidChannel(Notifications);

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  console.log("[push] existing permission status:", existingStatus);

  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    console.log("[push] permission request result:", status);
  }

  if (finalStatus !== "granted") {
    console.log("[push] permission not granted -- stopping here");
    return null;
  }

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) {
    console.log("[push] no EAS projectId found in app config -- cannot get push token yet");
    return null;
  }

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
    console.log("[push] obtained Expo push token:", tokenResponse.data);
    return tokenResponse.data;
  } catch (error: any) {
    // Android needs Firebase (google-services.json + FCM key on EAS) before
    // a push token exists; until then the app simply runs without push.
    const msg = String(error?.message || error);
    if (/Firebase|googleServicesFile|FCM/i.test(msg)) {
      console.log("[push] Android push isn't set up yet (Firebase). Skipping.");
    } else {
      console.log("[push] couldn't get a push token:", msg);
    }
    return null;
  }
}
