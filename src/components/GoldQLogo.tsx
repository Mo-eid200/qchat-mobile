import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaskedView from "@react-native-masked-view/masked-view";

// ✅ Single shared source for the "Q Chat" gold-gradient logo mark —
// was previously duplicated with slightly different numbers across
// ChatHeader.tsx, SidebarLogoHeader.tsx, and login.tsx, which is
// exactly why they looked inconsistent with each other.
export function GoldQLogo({
  size = 26,
  chatColor = "#ffffff",
  gap = -1,
}: {
  size?: number;
  chatColor?: string;
  gap?: number;
}) {
  // ✅ FIX: the mask box height was exactly `size` (1x the font
  // size), leaving zero room below the baseline for the "Q"'s
  // descender (the tail) — it was getting clipped, making the
  // letter read as an "O". A serif "Q" needs roughly 1.45x its
  // font size to show the descender in full (same ratio
  // login.tsx's already-correct version uses — 38px box for a
  // ~26px glyph). marginTop nudges the taller box back up so
  // "Chat" beside it still sits on the same visual baseline.
  const boxHeight = Math.round(size * 1.45);
  const topOffset = Math.round((boxHeight - size) * 0.55);

  return (
    <View style={styles.row}>
      <MaskedView
        style={{ height: boxHeight, width: size * 0.85, marginTop: -topOffset }}
        maskElement={
          <Text style={[styles.q, { fontSize: size, lineHeight: boxHeight }]}>Q</Text>
        }
      >
        <LinearGradient
          colors={["#fff3d6", "#f5c563", "#c8891f"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={{ height: boxHeight, width: size * 0.85 }}
        />
      </MaskedView>
      <Text
        style={[
          styles.chat,
          { fontSize: size * 0.77, lineHeight: size, color: chatColor, marginLeft: gap },
        ]}
      >
        Chat
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  q: {
    fontFamily: "PTSerif_700Bold",
    letterSpacing: -0.5,
    color: "#000",
  },
  chat: {
    fontFamily: "PTSerif_400Regular",
    letterSpacing: -0.3,
  },
});
