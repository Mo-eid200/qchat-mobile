import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator } from "@/components/ink";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, type TextInputProps } from "react-native";
import { TextInput } from "./AppText";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../constants/colors";
import { useAppFont } from "../../lib/useAppFont";
import { enterUp, PressableScale } from "../../lib/motion";
import SlideModal from "./SlideModal";

// =====================================================================
// The building blocks every full-screen sheet in the app shares: the same
// header, the same rise-in of content, the same readable width on
// tablets, grouped rows, inputs and buttons — so every screen looks and
// moves the same way.
// =====================================================================

export function Sheet({
  visible,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const { width } = useWindowDimensions();
  const inner = [styles.inner, width >= 700 && { maxWidth: 660 }];

  return (
    <SlideModal visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={[inner, styles.headerRow, { paddingTop: Platform.OS === "android" ? insets.top + 10 : 14 }]}>
          <BackButton onPress={onClose} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>{title}</Text>
            {!!subtitle && <Text style={[styles.subtitle, { fontFamily: fontRegular, color: colors.textMuted }]}>{subtitle}</Text>}
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: footer ? 20 : insets.bottom + 30 }} keyboardShouldPersistTaps="handled">
          <Animated.View entering={enterUp(60)} style={inner}>
            {children}
          </Animated.View>
        </ScrollView>
        {footer ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + 12, borderTopColor: colors.border }]}>
            <View style={inner}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SlideModal>
  );
}

/** The round back button every page uses; presses in with a little spring. */
export function BackButton({ onPress }: { onPress: () => void }) {
  const colors = useColors();
  return (
    <PressableScale
      onPress={onPress}
      hitSlop={12}
      style={[styles.close, { backgroundColor: colors.surfaceFloating }]}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Feather name="chevron-left" size={20} color={colors.textSecondary} />
    </PressableScale>
  );
}

export function Group({ title, children, hint }: { title?: string; hint?: string; children: React.ReactNode }) {
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  return (
    <View style={{ marginBottom: 20 }}>
      {!!title && <Text style={[styles.groupTitle, { fontFamily: fontSemibold, color: colors.textMuted }]}>{title}</Text>}
      <View style={[styles.group, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>{children}</View>
      {!!hint && <Text style={[styles.hint, { fontFamily: fontRegular, color: colors.textMuted }]}>{hint}</Text>}
    </View>
  );
}

export function Row({
  label,
  detail,
  right,
  onPress,
  destructive,
  last,
}: {
  label: string;
  detail?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  last?: boolean;
}) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const body = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { fontFamily: fontSemibold, color: destructive ? colors.destructive : colors.textPrimary }]}>{label}</Text>
        {!!detail && <Text style={[styles.rowDetail, { fontFamily: fontRegular, color: colors.textMuted }]}>{detail}</Text>}
      </View>
      {right}
      {onPress && !right && <Feather name="chevron-right" size={16} color={colors.textMuted} />}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const { label, style, ...rest } = props;
  return (
    <View style={{ marginBottom: 10 }}>
      {!!label && <Text style={[styles.fieldLabel, { fontFamily: fontSemibold, color: colors.textSecondary }]}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.textDisabled}
        {...rest}
        style={[styles.input, { fontFamily: fontRegular, color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.bg }, style]}
      />
    </View>
  );
}

export function Button({
  label,
  onPress,
  busy,
  disabled,
  kind = "primary",
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  kind?: "primary" | "secondary" | "danger";
}) {
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const bg = kind === "primary" ? "#ffffff" : kind === "danger" ? colors.destructive : "transparent";
  const fg = kind === "primary" ? "#0b0f19" : kind === "danger" ? "#ffffff" : colors.textPrimary;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || busy}
      style={[
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        kind === "secondary" && { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[styles.btnText, { fontFamily: fontSemibold, color: fg }]}>{label}</Text>}
    </PressableScale>
  );
}

export function Note({ text, tone = "muted" }: { text: string; tone?: "muted" | "ok" | "error" }) {
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const color = tone === "ok" ? "#6ee7b7" : tone === "error" ? colors.destructive : colors.textMuted;
  return <Text style={[styles.note, { fontFamily: fontRegular, color }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  inner: { width: "100%", paddingHorizontal: 20, alignSelf: "center" },
  headerRow: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingBottom: 16 },
  title: { fontSize: 24, lineHeight: 34 },
  subtitle: { fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  groupTitle: { fontSize: 11.5, letterSpacing: 0.6, textTransform: "uppercase", marginBottom: 8, marginLeft: 4 },
  group: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, overflow: "hidden" },
  hint: { fontSize: 12, lineHeight: 17, marginTop: 7, marginHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14 },
  rowLabel: { fontSize: 14.5 },
  rowDetail: { fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  fieldLabel: { fontSize: 12.5, marginBottom: 6 },
  input: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 12 : 9, fontSize: 15 },
  btn: { height: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, marginTop: 4 },
  btnText: { fontSize: 14.5 },
  note: { fontSize: 12.5, lineHeight: 18, marginVertical: 6 },
});
