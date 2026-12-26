import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { SPACE_MD } from "../constants/sizes";
import type { LangCode } from "../context/LanguageContext";
import { useTranslation } from "../i18n/useTranslation";
import { buildGreetingParts, getSeason, getTimePeriod } from "../lib/greetings";
import { useAppFont } from "../lib/useAppFont";
import { categorizeWeatherCode, fetchLocationWeather, WeatherCategory, weatherIconName } from "../lib/weather";
import AnimatedBackground from "./AnimatedBackground";

const LOCALE_MAP: Record<LangCode, string> = {
  en: "en-US",
  ar: "ar-EG",
  sq: "sq-AL",
  fr: "fr-FR",
  de: "de-DE",
  es: "es-ES",
  it: "it-IT",
  tr: "tr-TR",
  pt: "pt-PT",
};

export default function WelcomeScreen({ userName }: { userName: string }) {
  const { t, language } = useTranslation();
  const colors = useColors();
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const fontBold = useAppFont("bold");
  // 🔧 نفس فكرة login.tsx بالظبط -- PT Serif للإنجليزي، Cairo
  // للعربي تلقائيًا (PT Serif مش بيدعم عربي أصلاً). لحظة الترحيب دي
  // "لحظة براند" زي Settings/QChat/اللودر، مش نص واجهة عادي.
  const isArabicUI = language === "ar";
  const brandRegular = isArabicUI ? "Cairo_400Regular" : "PTSerif_400Regular";
  const brandSemibold = isArabicUI ? "Cairo_600SemiBold" : "PTSerif_700Bold";
  const brandBold = isArabicUI ? "Cairo_700Bold" : "PTSerif_700Bold";
  const [weather, setWeather] = useState<{ tempC: number; category: WeatherCategory; isDay: boolean } | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchLocationWeather().then((snapshot) => {
      if (cancelled || !snapshot) return;
      setWeather({
        tempC: snapshot.temperatureC,
        category: categorizeWeatherCode(snapshot.weatherCode),
        isDay: snapshot.isDay,
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const now = useMemo(() => new Date(), []);
  const period = getTimePeriod(now);
  const season = getSeason(now);
  const isDayFallback = now.getHours() >= 6 && now.getHours() < 18;

  const parts = useMemo(
    () => buildGreetingParts({ t, period, weatherCategory: weather?.category ?? null, tempC: weather?.tempC ?? null }),
    [weather, period, language]
  );

  // no name yet (still loading, or none on the account): drop the name and
  // its "يا" / comma instead of showing "أهلاً يا ، …"
  const template = userName
    ? parts.openingTemplate
    : parts.openingTemplate
        .replace(/\s*(يا\s*)?\{name\}\s*/, " ")
        .replace(/\s+([،,.!؟?])/g, "$1")
        .replace(/^[\s،,]+|[\s،,]+$/g, "");
  const [beforeName, afterName = ""] = template.split("{name}");

  const locale = LOCALE_MAP[language];
  const weekdayLabel = now.toLocaleDateString(locale, { weekday: "long" });
  const dateLabel = now.toLocaleDateString(locale, { day: "numeric", month: "long" });

  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface }]}>
      <AnimatedBackground />

      <View style={styles.content}>
        <View style={styles.iconBadge}>
          <Feather
            name={weather ? weatherIconName(weather.category, weather.isDay) : isDayFallback ? "sun" : "moon"}
            size={moderateScale(24)}
            color={colors.textSecondary}
          />
        </View>

        <Text style={[styles.greetingLine, { fontFamily: brandSemibold, color: colors.textPrimary }]}>
          {beforeName}
          <Text style={[styles.nameHighlight, { fontFamily: brandBold, color: colors.accentOrange }]}>
            {userName}
          </Text>
          {afterName}
        </Text>

        {parts.weatherLine && (
          <Text style={[styles.weatherLine, { fontFamily: brandRegular, color: colors.textMuted }]}>
            {parts.weatherLine}
            {parts.tempC != null ? `  ·  ${parts.tempC}°` : ""}
          </Text>
        )}

        <View style={styles.closingPill}>
          <Text style={[styles.closingText, { fontFamily: brandSemibold, color: colors.textSecondary }]}>
            {parts.closing}
          </Text>
        </View>
      </View>

      {!keyboardVisible && (
        <View style={styles.metaRow}>
          <Feather name="calendar" size={moderateScale(12)} color={colors.textMuted} />
          <Text style={[styles.metaText, { fontFamily: brandRegular, color: colors.textMuted }]}>
            {weekdayLabel}، {dateLabel} · {t(`season_${season}` as const)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACE_MD * 1.5,
  },
  iconBadge: {
    width: moderateScale(52),
    height: moderateScale(52),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: verticalScale(18),
  },
  greetingLine: {
    fontSize: moderateScale(22),
    fontWeight: "600",
    textAlign: "center",
    lineHeight: moderateScale(30),
  },
  nameHighlight: {
    fontWeight: "700",
  },
  weatherLine: {
    fontSize: moderateScale(14),
    textAlign: "center",
    marginTop: verticalScale(8),
  },
  closingPill: {
    marginTop: verticalScale(18),
  },
  closingText: {
    fontSize: moderateScale(12.5),
    fontWeight: "500",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: moderateScale(6),
    paddingBottom: verticalScale(24),
  },
  metaText: {
    fontSize: moderateScale(11.5),
  },
});
