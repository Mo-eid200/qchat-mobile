import { isArabicText } from "../../lib/fonts";
import LottieView from "lottie-react-native";
import Animated from "react-native-reanimated";
import { enterFade } from "../../lib/motion";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import type { TranslationKey } from "../../i18n";
import { useAppFont } from "../../lib/useAppFont";

export type AIStage = "thinking" | "analyzing" | "searching" | "generating" | "writing";

const STAGE_KEY: Record<AIStage, TranslationKey> = {
  thinking: "ai_stage_thinking",
  analyzing: "ai_stage_analyzing",
  searching: "ai_stage_searching",
  generating: "ai_stage_generating",
  writing: "ai_stage_writing",
};

const LOTTIE_SOURCE = require("../../../assets/lottie/openqcore-loader.json");
const LOGO_SOURCE = require("../../../assets/corelogo.png");

// 🔧 عنصر واحد موحّد -- مش متكرر تحت كل رسالة. بيتلصق آخر حاجة في
// المحادثة بس، وليه حالتين: pending (اللوجو بيتحرك + اسم المرحلة)
// أو مستقر (اللوجو ثابت + جملة التنويه) لما الرد يخلص.
export default function AIStatusIndicator({
  pending,
  detail,
}: {
  pending?: AIStage | null;
  detail?: string;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const fontRegular = useAppFont("regular");

  if (pending) {
    return (
      <Animated.View entering={enterFade()} style={styles.row}>
        <View style={styles.lottieWrap}>
          <LottieView source={LOTTIE_SOURCE} autoPlay loop style={styles.lottie} />
        </View>
        {/* the live line from the server ("Searching the web for…") when there is one */}
        <Text style={[styles.label, { flexShrink: 1, fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={2}>
          {detail || t(STAGE_KEY[pending])}
        </Text>
      </Animated.View>
    );
  }

  return (
    <View style={styles.row}>
      <Image source={LOGO_SOURCE} style={styles.staticLogo} resizeMode="contain" />
      <Text
        style={[styles.label, styles.disclaimerText, { fontFamily: isArabicText(t("ai_disclaimer")) ? fontRegular : "PTSerif_400Regular", color: colors.textDisabled }]}
      >
        {t("ai_disclaimer")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(6),
    paddingVertical: moderateScale(6),
    paddingHorizontal: moderateScale(8),
  },
  lottieWrap: {
    width: moderateScale(36),
    height: moderateScale(36),
    alignItems: "center",
    justifyContent: "center",
    margin: -moderateScale(6),
  },
  lottie: {
    width: moderateScale(44),
    height: moderateScale(44),
  },
  staticLogo: {
    width: moderateScale(18),
    height: moderateScale(18),
  },
  label: {
    fontSize: moderateScale(13.5),
  },
  disclaimerText: {
    fontSize: moderateScale(11),
  },
});
