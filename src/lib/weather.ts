import * as Location from "expo-location";

export type WeatherSnapshot = {
  temperatureC: number;
  weatherCode: number;
  isDay: boolean;
};

export async function fetchLocationWeather(): Promise<WeatherSnapshot | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Low,
    });
    const { latitude, longitude } = position.coords;

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
    const res = await fetch(url);
    if (!res.ok) return null;

    const data = await res.json();
    const current = data.current_weather;
    if (!current) return null;

    return {
      temperatureC: Math.round(current.temperature),
      weatherCode: current.weathercode,
      isDay: current.is_day === 1,
    };
  } catch {
    // 🔧 لو الموقع مرفوض أو النداء فشل، بنرجع null والشاشة بترجع
    // لرسالة ترحيب مبنية على الوقت بس من غير طقس، مش بتكسر أو توقف.
    return null;
  }
}

export type WeatherCategory = "clear" | "cloudy" | "fog" | "rain" | "storm" | "snow";

export function categorizeWeatherCode(code: number): WeatherCategory {
  if (code === 0) return "clear";
  if ([1, 2, 3].includes(code)) return "cloudy";
  if ([45, 48].includes(code)) return "fog";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "rain";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([95, 96, 99].includes(code)) return "storm";
  return "clear";
}

// 🔧 بدل الإيموجي -- أسماء أيقونات Feather (نفس مكتبة الأيقونات
// المستخدمة في باقي التطبيق كله)، عشان الشكل يبقى متسق واحترافي
// وموحّد على كل الأجهزة.
export function weatherIconName(
  category: WeatherCategory,
  isDay: boolean
): "sun" | "moon" | "cloud" | "cloud-rain" | "cloud-snow" | "cloud-lightning" | "cloud-drizzle" {
  switch (category) {
    case "clear":
      return isDay ? "sun" : "moon";
    case "cloudy":
      return "cloud";
    case "fog":
      return "cloud-drizzle";
    case "rain":
      return "cloud-rain";
    case "storm":
      return "cloud-lightning";
    case "snow":
      return "cloud-snow";
  }
}
