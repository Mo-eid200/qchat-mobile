import { useTheme } from "../../context/ThemeContext";
import { View } from "react-native";
import { verticalScale } from "react-native-size-matters";
import { SPACE_MD, SPACE_SM } from "../../constants/sizes";
import { useColors } from "../../constants/colors";
import { GoldQLogo } from "../GoldQLogo";

export default function SidebarLogoHeader() {
  const colors = useColors();
  const { scheme } = useTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACE_SM, paddingHorizontal: SPACE_MD, paddingTop: verticalScale(10), paddingBottom: verticalScale(8) }}>
      <GoldQLogo size={26} chatColor={colors.textPrimary} onLight={scheme === "light"} />
    </View>
  );
}
