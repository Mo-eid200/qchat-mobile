import * as Updates from "expo-updates";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import QOpening, { OPENING_MS } from "../components/QOpening";
import { getStoredToken } from "../lib/api/authStorage";

/** Fetch a published update (waits at most 3.5s) and restart into it. */
async function applyPublishedUpdate(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false;
  try {
    const fetched = await Promise.race([
      (async () => {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return false;
        const result = await Updates.fetchUpdateAsync();
        return result.isNew;
      })(),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3500)),
    ]);
    if (fetched) {
      await Updates.reloadAsync();
      return true;
    }
  } catch {
    // offline or no update server: carry on with what's installed
  }
  return false;
}

/** The opening: the gold Q becomes "QChat" while the session is read and a
 *  published update, if there is one, is put in. */
export default function LoaderScreen() {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function checkAuthAndNavigate() {
      const started = Date.now();
      // a fix we published is put in right here, during this start screen,
      // instead of on the launch after next
      const [token, reloading] = await Promise.all([getStoredToken(), applyPublishedUpdate()]);
      if (reloading) return;
      timer = setTimeout(() => router.replace(token ? "/chat" : "/login"), Math.max(0, OPENING_MS - (Date.now() - started)));
    }
    checkAuthAndNavigate();
    return () => clearTimeout(timer);
  }, [router]);

  return <QOpening />;
}
