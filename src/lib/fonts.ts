import type { LangCode } from "../context/LanguageContext";

export type FontWeight = "regular" | "semibold" | "bold";

// 🔧 Cairo للعربي (بيدعمه بشكل ممتاز)، وPlus Jakarta Sans للاتيني --
// أقرب خط مجاني لروح خط Claude الحقيقي (Styrene، مدفوع ومش متاح).
const FONT_MAP: Record<"latin" | "arabic", Record<FontWeight, string>> = {
  latin: {
    regular: "PlusJakartaSans_400Regular",
    semibold: "PlusJakartaSans_600SemiBold",
    bold: "PlusJakartaSans_700Bold",
  },
  arabic: {
    regular: "Cairo_400Regular",
    semibold: "Cairo_600SemiBold",
    bold: "Cairo_700Bold",
  },
};

export function fontFor(language: LangCode, weight: FontWeight): string {
  return FONT_MAP[language === "ar" ? "arabic" : "latin"][weight];
}

// 🔧 بتكتشف لو محتوى النص نفسه عربي (بغض النظر عن لغة الواجهة
// الحالية) -- عشان رسالة مكتوبة عربي (حتى لو الواجهة إنجليزي) تاخد
// خط وأتجاه عربي صح، والعكس.
export function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}
