import { ActivityIndicator } from "@/components/ink";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { useColors } from "../constants/colors";
import { setStoredToken } from "../lib/api/authStorage";
import { queryClient } from "../lib/queryClient";

// Google / Microsoft sign-in comes back to qchat://auth-callback. Most
// of the time the sign-in sheet hands that link to the login screen
// directly; on some Android phones the system also opens it as a page.
// This page finishes the sign-in the same way, or goes back to the login
// screen with the reason, instead of "Unmatched Route".
export default function AuthCallback() {
  const router = useRouter();
  const colors = useColors();
  const params = useLocalSearchParams<{ token?: string; mfa_challenge?: string; signup?: string; auth_error?: string }>();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    (async () => {
      if (params.token) {
        await setStoredToken(String(params.token));
        queryClient.clear();
        router.replace("/chat");
        return;
      }
      if (params.mfa_challenge) {
        router.replace({ pathname: "/login", params: { mfa: String(params.mfa_challenge) } });
        return;
      }
      if (params.signup) {
        router.replace({ pathname: "/login", params: { auth_error: "NO_EMAIL" } });
        return;
      }
      router.replace({ pathname: "/login", params: { auth_error: String(params.auth_error || "FAILED") } });
    })();
  }, [params, router]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
      <ActivityIndicator color={colors.textSecondary} />
    </View>
  );
}
