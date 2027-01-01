import { forwardRef, useContext } from "react";
import {
  Pressable as RNPressable,
  StyleSheet,
  View as RNView,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { LanguageContext } from "../../context/LanguageContext";
import { Feather as InkFeather, isRtlText } from "../ink";
import { Text as AppText } from "./AppText";

// =====================================================================
// View, Pressable, Text and Feather for screens made of labels and rows
// (settings, menus, plans, sign in). In Arabic the same screen mirrors:
// rows run from the right, text starts at the right, and "forward" and
// "back" arrows turn round. In every other language they are the plain
// components. Code, the header and the message box do not use them.
// =====================================================================

export function useRtl(): boolean {
  return useContext(LanguageContext)?.language === "ar";
}

/** the same style with its row running the other way */
export function mirrored(style: StyleProp<ViewStyle>): StyleProp<ViewStyle> {
  const dir = StyleSheet.flatten(style)?.flexDirection;
  return dir === "row" ? [style, FLIPPED] : dir === "row-reverse" ? [style, FORWARD] : style;
}
const FLIPPED = { flexDirection: "row-reverse" } as const;
const FORWARD = { flexDirection: "row" } as const;
const FROM_RIGHT = { textAlign: "right" } as const;

export const View = forwardRef<RNView, ViewProps>(function View(props, ref) {
  const rtl = useRtl();
  return <RNView {...props} style={rtl ? mirrored(props.style) : props.style} ref={ref} />;
});
export type View = RNView;

export const Pressable = forwardRef<RNView, PressableProps>(function Pressable({ style, ...rest }, ref) {
  const rtl = useRtl();
  const flipped: PressableProps["style"] = !rtl
    ? style
    : typeof style === "function"
      ? (state) => mirrored(style(state))
      : mirrored(style);
  return <RNPressable {...rest} style={flipped} ref={ref} />;
});

/** An Arabic sentence that opens with a Latin word (“QChat إيه؟”) still reads
 *  from the right: an invisible right-to-left mark goes before it. */
function rtlText(children: React.ReactNode): React.ReactNode {
  const first = Array.isArray(children) ? children[0] : children;
  const all = Array.isArray(children) ? children.filter((c) => typeof c === "string").join("") : children;
  if (typeof first !== "string" || typeof all !== "string" || !isRtlText(all)) return children;
  if (isRtlText(first.match(/\p{L}/u)?.[0] ?? "")) return children; // it opens in Arabic already
  return Array.isArray(children) ? [RLM + first, ...children.slice(1)] : RLM + first;
}
const RLM = "\u200F";

export const Text = forwardRef<React.ComponentRef<typeof AppText>, TextProps>(function Text(props, ref) {
  const rtl = useRtl();
  if (!rtl) return <AppText {...props} ref={ref} />;
  return (
    <AppText {...props} style={[FROM_RIGHT, props.style]} ref={ref}>
      {rtlText(props.children)}
    </AppText>
  );
});

export function Feather(props: React.ComponentProps<typeof InkFeather>) {
  const rtl = useRtl();
  const name = !rtl
    ? props.name
    : props.name === "chevron-right"
      ? "chevron-left"
      : props.name === "chevron-left"
        ? "chevron-right"
        : props.name;
  return <InkFeather {...props} name={name} />;
}
Feather.glyphMap = InkFeather.glyphMap;
