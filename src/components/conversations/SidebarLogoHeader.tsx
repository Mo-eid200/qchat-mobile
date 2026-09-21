import { Image, StyleSheet, Text, View } from "react-native";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { SPACE_MD, SPACE_SM } from "../../constants/sizes";
import { useAppFont } from "../../lib/useAppFont";

const LOGO_SOURCE = require("../../../assets/corelogo.png");
const LOGO_SIZE = moderateScale(26);
const TITLE_SIZE = moderateScale(16);

export default function SidebarLogoHeader() {
  const fontBold = useAppFont("bold");
  const colors = useColors();

  return (
    <View style={styles.wrap}>
      <Image source={LOGO_SOURCE} style={{ width: LOGO_SIZE, height: LOGO_SIZE }} resizeMode="contain" />
      <Text style={[styles.name, { fontFamily: "PTSerif_700Bold", color: colors.textPrimary }]}> QXT Chat</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE_SM,
    paddingHorizontal: SPACE_MD,
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(8),
  },
  name: {
    fontSize: TITLE_SIZE,
    lineHeight: LOGO_SIZE,
  },
});
