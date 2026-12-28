import { Feather } from "@expo/vector-icons";
import { useViewer } from "../../context/ViewerContext";
import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { saveOrShareMedia } from "../../lib/media";
import { tap } from "../../lib/haptics";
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

/** One picture: fades in when it arrives, keeps its real shape when it's the only one,
 *  and (on Quark's pictures) carries a save button. */
function Picture({ src, single, onOpen, onSave, saving, label }: {
  src: string; single: boolean; onOpen: () => void; onSave?: () => void; saving?: boolean; label: string;
}) {
  const colors = useColors();
  const [ratio, setRatio] = useState(1);
  return (
    <Animated.View entering={FadeIn.duration(450)}>
      <Pressable
        onPress={onOpen}
        onLongPress={onSave}
        delayLongPress={350}
        style={[styles.imageBox, single ? [styles.imageSingle, { aspectRatio: ratio }] : styles.imageTile, { backgroundColor: colors.surfaceFloating }]}
        accessibilityRole="imagebutton"
        accessibilityLabel={label}
      >
        <Image
          source={{ uri: src }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={450}
          onLoad={(e) => {
            const w = e.source?.width, h = e.source?.height;
            if (single && w && h) setRatio(Math.max(0.6, Math.min(1.8, w / h)));
          }}
        />
        {onSave && (
          <Pressable onPress={onSave} hitSlop={8} style={styles.saveBtn} accessibilityRole="button" accessibilityLabel="Save">
            {saving ? <ActivityIndicator size="small" color="#fff" /> : <Feather name="download" size={moderateScale(15)} color="#fff" />}
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function MessageMedia({
  images = [],
  videos = [],
  files = [],
  align = "start",
  downloadable = false,
}: {
  images?: string[];
  videos?: string[];
  files?: ChatFile[];
  align?: "start" | "end";
  /** Quark's pictures get a save button */
  downloadable?: boolean;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontRegular = useAppFont("regular");
  const viewer = useViewer();
  const [saving, setSaving] = useState<string | null>(null);
  const open = (url: string, title?: string) => {
    if (isRemote(url)) viewer.open(url, title);
  };
  const save = async (url: string) => {
    if (saving) return;
    tap();
    setSaving(url);
    await saveOrShareMedia(url, t("media_save"));
    setSaving(null);
  };
  if (!images.length && !videos.length && !files.length) return null;

  const single = images.length === 1;

  return (
    <View style={[styles.wrap, { alignItems: align === "end" ? "flex-end" : "flex-start" }]}>
      {images.length > 0 && (
        <View style={[styles.grid, single && styles.gridSingle, align === "end" && { justifyContent: "flex-end" }]}>
          {images.map((src, i) => (
            <Picture
              key={`${src.slice(0, 120)}-${i}`}
              src={src}
              single={single}
              label={t("media_open_image")}
              onOpen={() => viewer.openImage(src)}
              onSave={downloadable ? () => save(src) : undefined}
              saving={saving === src}
            />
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
  imageSingle: { width: scale(260) },
  saveBtn: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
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
