// OpenQCore symbols v1.2.1. This file comes from the openqcore-symbols library: change it there, then run its sync.
/**
 * OpenQCore living ink in the mobile app.
 *
 * <Feather name="mail" size={18} color={c} />   every icon the app uses, by its usual name
 * <QuarkState tool="web_search" size={28} />    Quark at work: moves while it goes on
 * <ActivityIndicator />                          the loader: Quark's thinking line
 *
 * The drawings are the same files as on the websites (ink-core, ink-symbols).
 */
import { memo, useEffect, useState } from "react";
import { type ColorValue, processColor, type StyleProp, View, type ViewStyle } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { INK_ACCENT, INK_VIEWBOX, inkFrame, inkStill, type InkName, type StateName } from "./ink-draw";
import { quarkState } from "./quark-states";

export { isRtlText, quarkState } from "./quark-states";
export { planSymbol, type InkName, type StateName } from "./ink-draw";

/** Drawn frames per second on a phone. */
const FPS = 20;

/** How strong the wash is under this line: a faint grey line gets a quiet one (as on the web). */
const strength = (color: ColorValue): number => {
  const c = processColor(color);
  if (typeof c !== "number") return 1;
  const v = c >>> 0;
  const light = ((0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255) ** 0.8;
  return ((v >>> 24) / 255) * Math.min(1, Math.max(0.5, light * 1.05));
};

export interface InkProps {
  name: InkName;
  size?: number;
  color?: ColorValue;
  accent?: ColorValue;
  /** Keep moving (Quark's states and loaders). */
  play?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Ink = memo(function Ink({ name, size = 24, color = "#f6f4ef", accent, play = false, style }: InkProps) {
  const calm = useReducedMotion();
  const moving = play && !calm;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!moving) return;
    let raf = 0, t0 = 0, last = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (!t0) t0 = now;
      if (now - last < 1000 / FPS - 2) return;
      last = now;
      setSeconds((now - t0) / 1000);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [moving, name]);

  const layers = (moving ? inkFrame(name, seconds) : null) ?? inkStill(name);
  const quiet = accent ? 1 : strength(color);
  return (
    <Svg width={size} height={size} viewBox={INK_VIEWBOX} style={style} pointerEvents="none">
      {layers.map((l, i) => <Path key={i} d={l.d} fill={l.tone === "i" ? color : accent ?? INK_ACCENT} fillOpacity={l.tone === "i" ? l.o : l.o * quiet} />)}
    </Svg>
  );
});

/** Quark at work: the moving symbol for what is happening right now. */
export const QuarkState = memo(function QuarkState({ state, tool, kind, stage, ...rest }: Omit<InkProps, "name" | "play"> & {
  state?: StateName; tool?: string | null; kind?: string | null; stage?: string | null;
}) {
  return <Ink name={state ?? quarkState({ tool, kind, stage })} play {...rest} />;
});

/** The loader, in place of the phone's own spinner. */
export function ActivityIndicator({ size = "small", color, style }: { size?: "small" | "large" | number; color?: ColorValue; style?: StyleProp<ViewStyle> }) {
  const px = typeof size === "number" ? size : size === "large" ? 40 : 24;
  return (
    <View style={[{ alignItems: "center", justifyContent: "center" }, style]} accessibilityRole="progressbar">
      <Ink name="thinking" play size={px} color={color} />
    </View>
  );
}

/** A screen or a sheet on its way: the OpenQCore Q in ink. */
export function PageLoader({ size = 64, color = "#f6f4ef", style }: { size?: number; color?: ColorValue; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ alignItems: "center", justifyContent: "center" }, style]} accessibilityRole="progressbar">
      <Ink name="opening" play size={size} color={color} accent="#d4af37" />
    </View>
  );
}

// The names the app already uses (Feather's, and the few from other sets).
const NAMES = {
  "check": "check",
  "x": "x",
  "close": "x",
  "plus": "plus",
  "minus": "minus",
  "check-circle": "checkcircle",
  "check-square": "checkcircle",
  "x-circle": "xcircle",
  "x-octagon": "octagon",
  "x-square": "xcircle",
  "plus-circle": "pluscircle",
  "plus-square": "pluscircle",
  "minus-circle": "ban",
  "alert-circle": "alertcircle",
  "alert-triangle": "warning",
  "alert-octagon": "octagon",
  "info": "info",
  "help-circle": "help",
  "slash": "ban",
  "circle": "circle",
  "square": "stop",
  "stop-circle": "stop",
  "play": "play",
  "play-circle": "play",
  "pause": "pause",
  "pause-circle": "pausecircle",
  "more-horizontal": "more",
  "more-vertical": "morev",
  "menu": "menu",
  "loader": "thinking",
  "arrow-right": "arrowright",
  "arrow-left": "arrowleft",
  "arrow-up": "arrowup",
  "arrow-down": "arrowdown",
  "arrow-up-right": "arrowupright",
  "arrow-down-right": "arrowdownright",
  "arrow-up-circle": "upcircle",
  "arrow-down-circle": "downcircle",
  "chevron-right": "chevronright",
  "chevron-left": "chevronleft",
  "chevron-up": "chevronup",
  "chevron-down": "chevrondown",
  "corner-down-left": "enter",
  "corner-up-left": "undo",
  "corner-up-right": "share",
  "external-link": "external",
  "maximize": "maximize",
  "maximize-2": "maximize",
  "minimize": "minimize",
  "minimize-2": "minimize",
  "refresh-cw": "refresh",
  "refresh-ccw": "refresh",
  "rotate-ccw": "rotate",
  "rotate-cw": "refresh",
  "repeat": "refresh",
  "shuffle": "route",
  "edit": "pencil",
  "edit-2": "pencil",
  "edit-3": "pencil",
  "pen-tool": "brush",
  "feather": "brush",
  "scissors": "scissors",
  "image": "image",
  "camera": "camera",
  "film": "film",
  "video": "video",
  "youtube": "youtube",
  "music": "music",
  "headphones": "headphones",
  "volume-2": "volume",
  "volume-1": "volume",
  "volume": "volume",
  "volume-x": "volumeoff",
  "folder-open": "folderopen",
  "mic": "mic",
  "bar-chart": "chart",
  "bar-chart-2": "chart",
  "pie-chart": "gauge",
  "trending-up": "trendup",
  "trending-down": "trenddown",
  "activity": "activity",
  "target": "target",
  "crosshair": "crosshair",
  "compass": "compass",
  "thermometer": "thermometer",
  "sliders": "sliders",
  "settings": "settings",
  "filter": "sliders",
  "file": "file",
  "file-text": "filetext",
  "file-plus": "fileplus",
  "file-minus": "file",
  "book": "bookclosed",
  "book-open": "book",
  "bookmark": "bookmark",
  "type": "type",
  "hash": "hash",
  "percent": "calculator",
  "folder": "folder",
  "folder-plus": "folderplus",
  "clipboard": "clipboard",
  "copy": "copy",
  "layers": "layers",
  "grid": "grid",
  "layout": "panel",
  "sidebar": "panel",
  "list": "list",
  "columns": "kanban",
  "table": "table",
  "cpu": "chip",
  "server": "server",
  "database": "database",
  "hard-drive": "drive",
  "cloud": "cloud",
  "cloud-rain": "cloudrain",
  "cloud-drizzle": "cloudrain",
  "cloud-snow": "cloudsnow",
  "cloud-lightning": "cloudstorm",
  "wind": "wind",
  "upload-cloud": "cloudup",
  "download-cloud": "download",
  "git-branch": "branch",
  "git-merge": "merge",
  "git-pull-request": "pullrequest",
  "git-commit": "circledot",
  "github": "github",
  "code": "code",
  "terminal": "terminal",
  "tool": "wrench",
  "package": "package",
  "box": "package",
  "share": "share",
  "share-2": "share",
  "link": "link",
  "link-2": "link",
  "paperclip": "attach",
  "save": "save",
  "archive": "archive",
  "inbox": "inbox",
  "trash": "trash",
  "trash-2": "trash",
  "download": "download",
  "upload": "upload",
  "search": "search",
  "zoom-in": "zoomin",
  "zoom-out": "zoomout",
  "shield": "shield",
  "shield-off": "shieldoff",
  "lock": "lock",
  "unlock": "lock",
  "key": "key",
  "eye": "eye",
  "eye-off": "eyeoff",
  "eye-outline": "eye",
  "fingerprint": "fingerprint",
  "face-recognition": "face",
  "user": "user",
  "users": "users",
  "user-plus": "userplus",
  "user-minus": "userminus",
  "user-check": "usercheck",
  "user-x": "userminus",
  "briefcase": "briefcase",
  "home": "home",
  "thumbs-up": "like",
  "thumbs-down": "dislike",
  "smile": "smile",
  "heart": "heart",
  "flag": "flag",
  "award": "award",
  "star": "star",
  "gift": "gift",
  "zap": "bolt",
  "sun": "sun",
  "moon": "moon",
  "sunrise": "sun",
  "sunset": "sun",
  "droplet": "cloudrain",
  "umbrella": "cloudrain",
  "globe": "globe",
  "map-pin": "mappin",
  "map": "mappin",
  "navigation": "send",
  "credit-card": "card",
  "dollar-sign": "dollar",
  "tag": "tag",
  "shopping-bag": "bag",
  "shopping-cart": "bag",
  "monitor": "monitor",
  "smartphone": "mobile",
  "tablet": "tablet",
  "phone": "phone",
  "phone-call": "phone",
  "wifi": "wifi",
  "wifi-off": "wifioff",
  "radio": "radio",
  "battery": "battery",
  "battery-charging": "battery",
  "power": "power",
  "bell": "bell",
  "bell-off": "belloff",
  "calendar": "calendar",
  "clock": "clock",
  "watch": "clock",
  "mail": "mail",
  "message-circle": "message",
  "message-square": "chat",
  "send": "send",
  "at-sign": "at",
  "log-in": "login",
  "log-out": "logout",
  "slack": "hash",
  "life-buoy": "lifebuoy",
  "coffee": "smile",
} as const satisfies Record<string, InkName>;
export type IconName = keyof typeof NAMES;

function Icon({ name, size = 24, color, style }: { name: IconName; size?: number; color?: ColorValue; style?: StyleProp<ViewStyle> }) {
  return <Ink name={NAMES[name] ?? "spark"} play={name === "loader"} size={size} color={color} style={style} />;
}
export const Feather = Object.assign(Icon, { glyphMap: NAMES });
export const Ionicons = Feather;
export const MaterialCommunityIcons = Feather;
