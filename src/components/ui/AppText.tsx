import { forwardRef } from "react";
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from "react-native";

// The app's Text and TextInput. A phone's "font size" setting still makes
// text bigger (accessibility), but only up to MAX_FONT_SCALE, so headers,
// buttons and the message box keep their shape on any Android or iPhone.
export const MAX_FONT_SCALE = 1.35;

export const Text = forwardRef<RNText, TextProps>(function Text(props, ref) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} ref={ref} />;
});

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput(props, ref) {
  return <RNTextInput maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} ref={ref} />;
});

// TextInput's static helpers (State.currentlyFocusedInput, etc.) stay reachable
Object.assign(TextInput, { State: (RNTextInput as any).State });

// refs keep their usual types: useRef<TextInput>(null)
export type Text = RNText;
export type TextInput = RNTextInput;
