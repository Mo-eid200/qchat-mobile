import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useColors } from "../constants/colors";

// Return link from the in-app browser (payment / connecting an app). The
// sheet that opened it handles the result; this page only makes sure the
// link never shows "Unmatched Route": it goes straight back.
export default function ReturnLink() {
  const router = useRouter();
  const colors = useColors();
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/chat");
  }, [router]);
  return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
}
