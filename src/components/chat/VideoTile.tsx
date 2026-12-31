import { ActivityIndicator, Feather } from "@/components/ink";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { moderateScale, scale } from "react-native-size-matters";
import WebView from "react-native-webview";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { tap } from "../../lib/haptics";
import { downloadMedia, saveOrShareMedia } from "../../lib/media";
import { useAppFont } from "../../lib/useAppFont";
import { Text } from "../ui/AppText";

// A video on a message: its first frame in its real shape, playing in the
// app's own viewer on tap, with download and share under it.

function posterHtml(url: string) {
  const safe = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}video{width:100%;height:100%;object-fit:cover}</style></head>
<body><video src="${safe}#t=0.1" muted playsinline preload="metadata"></video><script>
var v=document.querySelector("video");v.addEventListener("loadedmetadata",function(){window.ReactNativeWebView.postMessage(v.videoWidth+"x"+v.videoHeight)});
</script></body></html>`;
}

export default function VideoTile({ src, onOpen }: { src: string; onOpen: () => void }) {
  const colors = useColors();
  const { t } = useTranslation();
  const font = useAppFont("regular");
  const [ratio, setRatio] = useState(16 / 9);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const [saved, setSaved] = useState(false);

  const run = async (kind: "download" | "share") => {
    if (busy) return;
    tap();
    setBusy(kind);
    if (kind === "share") await saveOrShareMedia(src, t("media_share"));
    else if ((await downloadMedia(src)) === "saved") {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
    setBusy(null);
  };

  const action = (kind: "download" | "share", icon: keyof typeof Feather.glyphMap, label: string) => (
    <Pressable onPress={() => run(kind)} hitSlop={4} style={styles.action} accessibilityRole="button" accessibilityLabel={label}>
      {busy === kind ? <ActivityIndicator size="small" color={colors.textSecondary} /> : <Feather name={icon} size={moderateScale(15)} color={colors.textSecondary} />}
      <Text style={[styles.actionText, { fontFamily: font, color: colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.wrap, ratio < 1 && styles.wrapTall]}>
      <Pressable onPress={onOpen} style={[styles.frame, { aspectRatio: ratio }]} accessibilityRole="button" accessibilityLabel={t("media_watch_video")}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <WebView
            source={{ html: posterHtml(src) }}
            originWhitelist={["about:*", "https://*"]}
            scrollEnabled={false}
            allowsInlineMediaPlayback
            onMessage={(e) => {
              const [w, h] = e.nativeEvent.data.split("x").map(Number);
              if (w > 0 && h > 0) setRatio(Math.max(0.5, Math.min(2.2, w / h)));
            }}
            style={styles.web}
          />
        </View>
        <View style={styles.play} pointerEvents="none">
          <Feather name="play" size={moderateScale(20)} color="#fff" />
        </View>
      </Pressable>
      <View style={styles.actions}>
        {action("download", saved ? "check" : "download", t("media_download"))}
        {action("share", "share", t("media_share"))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", maxWidth: Math.min(scale(300), 460) },
  wrapTall: { maxWidth: Math.min(scale(210), 320) },
  frame: { width: "100%", borderRadius: moderateScale(14), overflow: "hidden", backgroundColor: "#000", alignItems: "center", justifyContent: "center" },
  web: { flex: 1, backgroundColor: "#000", opacity: 0.99 },
  play: { width: moderateScale(48), height: moderateScale(48), borderRadius: moderateScale(24), backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: moderateScale(4), marginTop: moderateScale(2) },
  action: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, paddingHorizontal: moderateScale(8) },
  actionText: { fontSize: moderateScale(12.5) },
});
