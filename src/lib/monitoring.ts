import * as Sentry from "@sentry/react-native";
import Constants from "expo-constants";

// Crash and error reports. Off until a DSN is set: add
// EXPO_PUBLIC_SENTRY_DSN to .env (and to the EAS environment for builds).
// No message text, files or personal data is attached: only the error,
// its stack, the app version and the device type.
const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const monitoringEnabled = !!DSN;

export function initMonitoring() {
  if (!DSN) return;
  Sentry.init({
    dsn: DSN,
    release: `qchat@${Constants.expoConfig?.version ?? "0"}`,
    environment: __DEV__ ? "development" : "production",
    enabled: !__DEV__,
    sendDefaultPii: false,
    tracesSampleRate: 0.1,
    beforeBreadcrumb(crumb) {
      // network breadcrumbs can carry request bodies: keep only the URL and status
      if (crumb.category === "xhr" || crumb.category === "fetch") {
        const { url, status_code, method } = (crumb.data ?? {}) as any;
        return { ...crumb, data: { url, status_code, method } };
      }
      return crumb;
    },
  });
}

export function reportError(error: unknown, context?: Record<string, unknown>) {
  if (!DSN) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}

/** wraps the root component so crashes in rendering are reported */
export const wrapRoot = <T,>(C: T): T => (DSN ? (Sentry.wrap(C as any) as T) : C);
