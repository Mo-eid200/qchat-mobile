import { Feather, ActivityIndicator } from "@/components/ink";
import { Image } from "expo-image";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Modal, Platform, Pressable, Share, StyleSheet, View } from "react-native";
import { Text } from "../components/ui/AppText";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WebView from "react-native-webview";
import { useColors } from "../constants/colors";
import { enterFade } from "../lib/motion";
import SlideModal from "../components/ui/SlideModal";
import { useTranslation } from "../i18n/useTranslation";
import { downloadMedia, saveOrShareMedia } from "../lib/media";

// =====================================================================
// Everything opens inside the app: photos full screen, and videos,
// documents and links in a built-in viewer, instead of jumping out to a
// browser.
// =====================================================================

type ViewerValue = {
  openImage: (url: string) => void;
  /** a video, document or web page, shown inside the app */
  openWeb: (url: string, title?: string) => void;
  /** picks the right viewer for any URL */
  open: (url: string, title?: string) => void;
};

const ViewerContext = createContext<ViewerValue | null>(null);

const isImage = (u: string) => /\.(png|jpe?g|gif|webp|heic|avif)(\?|$)/i.test(u);
const isVideo = (u: string) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(u);
const isDoc = (u: string) => /\.(pdf|docx?|xlsx?|pptx?)(\?|$)/i.test(u);

function videoHtml(url: string) {
  const safe = url.replace(/"/g, "%22");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#000;display:flex;align-items:center;justify-content:center}
video{width:100%;max-height:100%}</style></head>
<body><video src="${safe}" controls autoplay playsinline></video></body></html>`;
}

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { t } = useTranslation();
  const [image, setImage] = useState<string | null>(null);
  const [web, setWeb] = useState<{ url: string; title?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // keeps the page on screen while it slides out
  const [lastWeb, setLastWeb] = useState<{ url: string; title?: string } | null>(null);

  const openImage = useCallback((url: string) => setImage(url), []);
  const openWeb = useCallback((url: string, title?: string) => {
    setLoading(true);
    setWeb({ url, title });
    setLastWeb({ url, title });
  }, []);
  const open = useCallback(
    (url: string, title?: string) => {
      if (/^data:image\//i.test(url)) return openImage(url);
      if (!/^https?:\/\//i.test(url)) return;
      if (isImage(url)) openImage(url);
      else openWeb(url, title);
    },
    [openImage, openWeb]
  );

  const value = useMemo(() => ({ openImage, openWeb, open }), [openImage, openWeb, open]);

  const shown = web ?? lastWeb;
  const source = shown
    ? isVideo(shown.url)
      ? { html: videoHtml(shown.url) }
      : isDoc(shown.url) && Platform.OS === "android"
        ? // Android's web view can't show PDFs or Office files directly
          { uri: `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(shown.url)}` }
        : { uri: shown.url }
    : undefined;

  return (
    <ViewerContext.Provider value={value}>
      {children}

      {/* photo, full screen */}
      <Modal visible={!!image} transparent animationType="fade" onRequestClose={() => setImage(null)} statusBarTranslucent>
        <View style={styles.imageBackdrop}>
          {image && (
            <Animated.View entering={enterFade()} style={StyleSheet.absoluteFill}>
              <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="contain" transition={200} />
            </Animated.View>
          )}
          <View style={[styles.imageBar, { top: insets.top + 8 }]}>
            <Pressable
              onPress={async () => {
                if (!image || saving) return;
                setSaving(true);
                await saveOrShareMedia(image, "QChat");
                setSaving(false);
              }}
              hitSlop={10}
              style={styles.roundBtn}
              accessibilityRole="button"
              accessibilityLabel="Save"
            >
              {saving ? <ActivityIndicator size="small" color="#fff" /> : <Feather name="download" size={18} color="#fff" />}
            </Pressable>
            <Pressable onPress={() => setImage(null)} hitSlop={10} style={styles.roundBtn}>
              <Feather name="x" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* video, document or page */}
      <SlideModal visible={!!web} onRequestClose={() => setWeb(null)}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={[styles.webHead, { paddingTop: Platform.OS === "android" ? insets.top + 8 : 10, borderBottomColor: colors.border }]}>
            <Text style={[styles.webTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {shown?.title || shown?.url.replace(/^https?:\/\//, "").split(/[?#]/)[0]}
            </Text>
            {shown && isVideo(shown.url) && (
              <Pressable
                onPress={async () => {
                  if (saving) return;
                  setSaving(true);
                  await downloadMedia(shown.url);
                  setSaving(false);
                }}
                hitSlop={10}
                style={[styles.headBtn, { backgroundColor: colors.surfaceFloating }]}
                accessibilityRole="button"
                accessibilityLabel={t("media_download")}
              >
                {saving ? <ActivityIndicator size="small" color={colors.textSecondary} /> : <Feather name="download" size={16} color={colors.textSecondary} />}
              </Pressable>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={t("media_share")} onPress={() => web && (isVideo(web.url) ? saveOrShareMedia(web.url, "QChat") : Share.share({ url: web.url, message: web.url }))} hitSlop={10} style={[styles.headBtn, { backgroundColor: colors.surfaceFloating }]}>
              <Feather name="share" size={16} color={colors.textSecondary} />
            </Pressable>
            <Pressable onPress={() => setWeb(null)} hitSlop={10} style={[styles.headBtn, { backgroundColor: colors.surfaceFloating }]}>
              <Feather name="x" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
          {source && (
            <WebView
              source={source as any}
              onLoadEnd={() => setLoading(false)}
              allowsInlineMediaPlayback
              allowsFullscreenVideo
              mediaPlaybackRequiresUserAction={false}
              setSupportMultipleWindows={false}
              style={{ flex: 1, backgroundColor: colors.bg }}
            />
          )}
          {loading && <ActivityIndicator style={styles.spinner} color={colors.textSecondary} />}
        </View>
      </SlideModal>
    </ViewerContext.Provider>
  );
}

export function useViewer(): ViewerValue {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used within ViewerProvider");
  return ctx;
}

const styles = StyleSheet.create({
  imageBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.96)" },
  imageBar: { position: "absolute", right: 14, flexDirection: "row", gap: 10 },
  roundBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
  webHead: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  webTitle: { flex: 1, fontSize: 15, fontWeight: "600" },
  headBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  spinner: { position: "absolute", top: "50%", left: 0, right: 0 },
});
