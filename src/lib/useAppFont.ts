import { useLanguage } from "../context/LanguageContext";
import { fontFor, FontWeight } from "./fonts";

// 🔧 استخدام: fontFamily: useAppFont("bold") -- بيرجع "Inter_700Bold"
// لو اللغة إنجليزي (أو أي لغة لاتينية)، و"IBMPlexSansArabic_700Bold"
// أوتوماتيك لو اللغة عربي. مفيش داعي تكتب اسم الخط يدوي في أي مكان.
export function useAppFont(weight: FontWeight = "regular"): string {
  const { language } = useLanguage();
  return fontFor(language, weight);
}
