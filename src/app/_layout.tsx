import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { queryClient } from "../lib/queryClient";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as SystemUI from "expo-system-ui";
import { LanguageProvider } from "../context/LanguageContext";
import { WorkspaceProvider } from "../context/WorkspaceContext";
import { AgentRuntimeProvider } from "../context/AgentRuntimeContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { AccentProvider } from "../context/AccentContext";
import { SoundProvider } from "../context/SoundContext";
import { SecurityProvider } from "../context/SecurityContext";
import AppLockGate from "../components/AppLockGate";
import { colorsFor } from "../constants/colors";

// 🔧 لازم يبقى مكوّن منفصل جوه الـ Providers (مش في RootLayout
// نفسه) عشان useTheme() محتاج يكون جوه ThemeProvider أصلاً. بيظبط
// لون خلفية نافذة أندرويد الأصلية حسب الثيم الحالي فعليًا (مش لون
// ثابت دايمًا)، عشان الفلاش اللي بيبان لحظة عند تغيير حجم الشاشة
// يبقى بلون صح سواء Dark أو Light.
function AppShell() {
  const { scheme, ready } = useTheme();

  useEffect(() => {
    if (!ready) return;
    SystemUI.setBackgroundColorAsync(colorsFor(scheme).bg);
  }, [scheme, ready]);

  return (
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
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AccentProvider>
          <SoundProvider>
            <SecurityProvider>
              <LanguageProvider>
                <WorkspaceProvider>
                  <AgentRuntimeProvider>
                    <AppLockGate>
                      <AppShell />
                    </AppLockGate>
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
