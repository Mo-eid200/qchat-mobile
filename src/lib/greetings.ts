import type { TranslationKey } from "../i18n";
import type { WeatherCategory } from "./weather";

export type TimePeriod = "morning" | "afternoon" | "evening" | "night";
export type Season = "spring" | "summer" | "autumn" | "winter";

export function getTimePeriod(date: Date): TimePeriod {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function getSeason(date: Date): Season {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

const OPENING_COUNTS: Record<TimePeriod, number> = { morning: 6, afternoon: 5, evening: 5, night: 5 };
const WEATHER_COUNTS: Record<WeatherCategory, number> = { clear: 3, cloudy: 3, fog: 2, rain: 3, storm: 2, snow: 2 };
const CLOSING_COUNTS: Record<TimePeriod, number> = { morning: 4, afternoon: 3, evening: 3, night: 3 };

// 🔧 t() بيرجع string بس، مفيهوش دعم لمصفوفات -- فبدل ما نخزن
// المصفوفات في الكود، كل جملة بديلة ليها مفتاح مرقم منفصل في ملفات
// اللغة (greeting_open_morning_1, _2, _3...)، والاختيار العشوائي
// بيحصل هنا بترقيم عشوائي بيتحول لاسم مفتاح.
function randomKey(prefix: string, count: number): TranslationKey {
  const n = Math.floor(Math.random() * count) + 1;
  return `${prefix}_${n}` as TranslationKey;
}

export type GreetingParts = {
  openingTemplate: string; // فيها "{name}" لسه موجودة كنص حرفي
  weatherLine: string | null;
  tempC: number | null;
  closing: string;
};

export function buildGreetingParts({
  t,
  period,
  weatherCategory,
  tempC,
}: {
  t: (key: TranslationKey) => string;
  period: TimePeriod;
  weatherCategory?: WeatherCategory | null;
  tempC?: number | null;
}): GreetingParts {
  const openingTemplate = t(randomKey(`greeting_open_${period}`, OPENING_COUNTS[period]));
  const closing = t(randomKey(`greeting_close_${period}`, CLOSING_COUNTS[period]));
  const weatherLine = weatherCategory
    ? t(randomKey(`greeting_weather_${weatherCategory}`, WEATHER_COUNTS[weatherCategory]))
    : null;

  return { openingTemplate, weatherLine, tempC: tempC ?? null, closing };
}
