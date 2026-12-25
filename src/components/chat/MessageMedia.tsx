import { Feather } from "@expo/vector-icons";
import { useViewer } from "../../context/ViewerContext";
import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale, scale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import type { ChatFile } from "../../types/chat";

// Photos, videos and files on a message: images as a tidy grid that fits
// any phone width, videos and files as tappable cards. Remote items open
// in the in-app browser; local ones (still uploading) just show.

function isRemote(url: string) {
  return /^https?:\/\//i.test(url);
}


function fileLabel(f: ChatFile) {
  if (f.name) return f.name;
  try {
    return decodeURIComponent(f.url.split("?")[0].split("/").pop() || "File");
  } catch {
    return "File";
  }
}

function fileIcon(f: ChatFile): keyof typeof Feather.glyphMap {
  const n = (f.name || f.url).toLowerCase();
  if (/\.(xlsx?|csv)(\?|$)/.test(n)) return "grid";
  if (/\.(pptx?)(\?|$)/.test(n)) return "monitor";
  if (/\.(zip|rar|7z)(\?|$)/.test(n)) return "archive";
  return "file-text";
}

export default function MessageMedia({
  images = [],
  videos = [],
  files = [],
  align = "start",
}: {
  images?: string[];
  videos?: string[];
  files?: ChatFile[];
  align?: "start" | "end";
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontRegular = useAppFont("regular");
  const viewer = useViewer();
  const open = (url: string, title?: string) => {
    if (isRemote(url)) viewer.open(url, title);
  };
  if (!images.length && !videos.length && !files.length) return null;

  const single = images.length === 1;

  return (
    <View style={[styles.wrap, { alignItems: align === "end" ? "flex-end" : "flex-start" }]}>
      {images.length > 0 && (
        <View style={[styles.grid, single && styles.gridSingle, align === "end" && { justifyContent: "flex-end" }]}>
          {images.map((src, i) => (
            <Pressable
              key={`${src}-${i}`}
              onPress={() => isRemote(src) && viewer.openImage(src)}
              style={[styles.imageBox, single ? styles.imageSingle : styles.imageTile, { backgroundColor: colors.surfaceFloating }]}
              accessibilityRole="imagebutton"
              accessibilityLabel={t("media_open_image")}
            >
              <Image source={{ uri: src }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            </Pressable>
          ))}
        </View>
      )}

      {videos.map((src, i) => (
        <Pressable
          key={`${src}-${i}`}
          onPress={() => open(src)}
          style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}
          accessibilityRole="button"
        >
          <View style={[styles.cardIcon, { backgroundColor: `${colors.accentBlue}22` }]}>
            <Feather name="play" size={moderateScale(16)} color={colors.accentBlue} />
          </View>
          <Text style={[styles.cardText, { fontFamily: fontRegular, color: colors.textPrimary }]} numberOfLines={1}>
            {t("media_watch_video")}
          </Text>
          <Feather name="external-link" size={moderateScale(14)} color={colors.textMuted} />
        </Pressable>
      ))}

      {files.map((f, i) => (
        <Pressable
          key={`${f.url}-${i}`}
          onPress={() => open(f.url, fileLabel(f))}
          style={[styles.card, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}
          accessibilityRole="button"
        >
          <View style={[styles.cardIcon, { backgroundColor: `${colors.accentBlue}22` }]}>
            <Feather name={fileIcon(f)} size={moderateScale(16)} color={colors.accentBlue} />
          </View>
          <Text style={[styles.cardText, { fontFamily: fontRegular, color: colors.textPrimary }]} numberOfLines={1}>
            {fileLabel(f)}
          </Text>
          {isRemote(f.url) && <Feather name="external-link" size={moderateScale(14)} color={colors.textMuted} />}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: moderateScale(8), marginBottom: moderateScale(8), width: "100%" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: moderateScale(6), maxWidth: scale(300) },
  gridSingle: { maxWidth: scale(280) },
  imageBox: { overflow: "hidden", borderRadius: moderateScale(14) },
  imageSingle: { width: scale(260), aspectRatio: 1 },
  imageTile: { width: scale(118), height: scale(118) },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(10),
    borderRadius: moderateScale(14),
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: moderateScale(10),
    paddingHorizontal: moderateScale(12),
    maxWidth: scale(300),
    minWidth: scale(200),
  },
  cardIcon: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(9),
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { flex: 1, fontSize: moderateScale(13) },
});
