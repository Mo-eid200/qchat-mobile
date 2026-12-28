import { useCallback, useEffect } from "react";
import NotificationTapHandler from "../components/NotificationTapHandler";
import { initMonitoring, wrapRoot } from "../lib/monitoring";
import { warmAppCheck } from "../lib/security/appCheck";
import { ViewerProvider } from "../context/ViewerContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { AppState } from "react-native";
import { ensureDeviceKey, getStoredToken, onSessionEnded } from "../lib/api/authStorage";
import { apiRequest } from "../lib/api/client";
import { queryClient } from "../lib/queryClient";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SystemUI from "expo-system-ui";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import { PTSerif_400Regular, PTSerif_700Bold } from "@expo-google-fonts/pt-serif";
import { NotoNaskhArabic_400Regular, NotoNaskhArabic_700Bold } from "@expo-google-fonts/noto-naskh-arabic";
import { LanguageProvider } from "../context/LanguageContext";
import { WorkspaceProvider } from "../context/WorkspaceContext";
import { AgentRuntimeProvider } from "../context/AgentRuntimeContext";
import { BillingProvider } from "../context/BillingContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { AccentProvider } from "../context/AccentContext";
import { SoundProvider } from "../context/SoundContext";
import { SecurityProvider } from "../context/SecurityContext";
import AppLockGate from "../components/AppLockGate";
import { colorsFor } from "../constants/colors";

// ✅ FIX: fonts (including PTSerif_700Bold/PTSerif_400Regular used by
// GoldQLogo.tsx everywhere — the shared "Q Chat" logo mark) were only
// loaded inside index.tsx's own useFonts() call, meaning they were
// only guaranteed available on that ONE screen. Any other screen
// (chat.tsx, login.tsx if opened directly via deep link, etc) had no
// guarantee the fonts had finished loading, silently falling back to
// the system sans-serif font instead of PT Serif — exactly what was
// reported in ChatHeader.tsx and SidebarLogoHeader.tsx. Loading them
// once here, app-wide, before any screen renders, fixes this for
// every current and future screen at once.
SplashScreen.preventAutoHideAsync().catch(() => {});
initMonitoring();
warmAppCheck();

// 🔧 لازم يبقى مكوّن منفصل جوه الـ Providers (مش في RootLayout
// نفسه) عشان useTheme() محتاج يكون جوه ThemeProvider أصلاً. بيظبط
// لون خلفية نافذة أندرويد الأصلية حسب الثيم الحالي فعليًا (مش لون
// ثابت دايمًا)، عشان الفلاش اللي بيبان لحظة عند تغيير حجم الشاشة
// يبقى بلون صح سواء Dark أو Light.
// Keeps the phone signed in: renews the session when the app comes back, gives
// accounts signed in before device keys one, and when the session is really
// over (signed out elsewhere, password changed) goes to the sign-in screen
// with a word on why — never a chat with empty lists.
function SessionWatcher() {
  const router = useRouter();
  useEffect(() => {
    ensureDeviceKey();
    const off = onSessionEnded(() => {
      queryClient.clear();
      router.replace({ pathname: "/login", params: { auth_error: "SESSION_ENDED" } });
    });
    // a quiet check that the session still stands (signed out elsewhere, password changed):
    // the API client renews it, or ends it and the listener above takes over
    let lastCheck = 0;
    const check = () => {
      if (Date.now() - lastCheck < 5 * 60_000) return;
      lastCheck = Date.now();
      getStoredToken().then((tok) => {
        if (tok) apiRequest("/api/v1/auth/me").catch(() => {});
      });
    };
    check();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => {
      off();
      sub.remove();
    };
  }, [router]);
  return null;
}

function AppShell() {
  const { scheme, ready } = useTheme();

  useEffect(() => {
    if (!ready) return;
    SystemUI.setBackgroundColorAsync(colorsFor(scheme).bg);
  }, [scheme, ready]);

  return (
    <>
    <NotificationTapHandler />
    <SessionWatcher />
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "fade",
        animationDuration: 280,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="chat" />
      <Stack.Screen name="auth-callback" options={{ animation: "none" }} />
      <Stack.Screen name="billing" options={{ animation: "none", presentation: "transparentModal" }} />
      <Stack.Screen name="plugins" options={{ animation: "none", presentation: "transparentModal" }} />
    </Stack>
    </>
  );
}

function RootLayout() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    SpaceGrotesk_700Bold,
    PTSerif_700Bold,
    PTSerif_400Regular,
    NotoNaskhArabic_400Regular,
    NotoNaskhArabic_700Bold,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AccentProvider>
          <SoundProvider>
            <SecurityProvider>
              <LanguageProvider>
                <WorkspaceProvider>
                  <AgentRuntimeProvider>
                    <BillingProvider>
                      <ViewerProvider>
                        <AppLockGate>
                          <AppShell />
                        </AppLockGate>
                      </ViewerProvider>
                    </BillingProvider>
                  </AgentRuntimeProvider>
                </WorkspaceProvider>
              </LanguageProvider>
            </SecurityProvider>
          </SoundProvider>
        </AccentProvider>
      </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

export default wrapRoot(RootLayout);
