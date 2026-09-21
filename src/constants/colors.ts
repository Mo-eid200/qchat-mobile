import { useTheme } from "../context/ThemeContext";
import { useAccent } from "../context/AccentContext";

// 🔧 كل ملف لسه بيستورد { COLORS } مباشرة (النمط القديم) هيفضل شغال
// بالظبط زي ما هو -- COLORS = DARK_COLORS دايمًا، من غير أي تأثير.
// التحويل لـ useColors() بيحصل ملف بملف، بالظبط زي ما عملنا مع
// إضافة الألوان نفسها أول مرة -- خطوة غير كاسرة، مش كل حاجة مرة واحدة.

// 🔧 كانت #05070f -- قريبة جدًا من الأسود النقي. دلوقتي درجة كحلي/
// نيلي فاتحة شوية وحديثة (#10131c)، مريحة أكتر للعين بدون ما تفقد
// إحساس "الداكن" أو تتقارب مع surface اللي فوقها.
export const DARK_COLORS = {
  bg: "#10131c",
  surface: "#151517",
  surfaceElevated: "#1c1c1e",
  surfaceFloating: "#232326",
  border: "rgba(255,255,255,0.08)",
  borderSubtle: "rgba(255,255,255,0.06)",
  textPrimary: "#f2f2f2",
  textSecondary: "#e5e5e7",
  textMuted: "rgba(255,255,255,0.45)",
  textDisabled: "rgba(255,255,255,0.3)",
  accentBlue: "#4a90e2",
  accentRed: "#ef4444",
  accentOrange: "#E8734A",
  accentViolet: "#a78bfa",
  accentGold: "#f5c542",
  destructive: "#ff5c5c",
  // 🔧 لون خلفية القوائم الجانبية المنسدلة (LiquidEdgeTab) -- شبه
  // صلب (opacity عالية) عشان يبقى مقروء ومايتلغبطش مع خلفية الشاشة
  // اللي وراه.
  panelTint: "rgba(10,11,15,0.94)",
};

// 🔧 الخلفية الأساسية بقت رمادي فاتح جدًا (#f5f5f7) بدل أبيض نقي
// فاقع -- زي ما بتعمل iOS نفسها (systemGroupedBackground). الأبيض
// النقي (#ffffff) سيبناه بس للعناصر "المرفوعة" (الشيتات/الكروت) عشان
// تبان طبقة واضحة فوق الخلفية بدل ما كل حاجة تندمج في أبيض واحد مسطّح.
// 🔧 surface بقت نفس القيمة الأساسية بالظبط بتاعة panelTint --
// rgba(178,217,247) = #B2D9F7 حرفيًا، مش تخمين لدرجة "قريبة منها".
export const LIGHT_COLORS: typeof DARK_COLORS = {
  bg: "#f5f5f7",
  surface: "#B2D9F7",
  surfaceElevated: "#ffffff",
  surfaceFloating: "#c9e3f9",
  border: "rgba(0,0,0,0.08)",
  borderSubtle: "rgba(0,0,0,0.06)",
  textPrimary: "#111113",
  textSecondary: "#3a3a3d",
  textMuted: "rgba(0,0,0,0.45)",
  textDisabled: "rgba(0,0,0,0.32)",
  // 🔧 ألوان التمييز نفسها في الاتنين -- الهوية البصرية للتطبيق
  // (الأزرق/الأحمر/البرتقالي/البنفسجي/الدهبي) ثابتة بغض النظر عن
  // المظهر، زي ما بتعمل معظم تطبيقات الذكاء الصناعي المعروفة.
  accentBlue: "#4a90e2",
  accentRed: "#ef4444",
  accentOrange: "#E8734A",
  accentViolet: "#a78bfa",
  accentGold: "#c99a1e",
  destructive: "#e0433a",
  // 🔧 خففنا الشفافية شوية (من 0.94 لـ 0.85) عشان يبقى فيه إحساس
  // زجاجي حقيقي، مع الحفاظ على قراءة مريحة للنص (اللايت مود بطبيعته
  // متسامح أكتر مع الشفافية من الدارك).
  panelTint: "rgba(178,217,247,0.85)",
};

export type AppColors = typeof DARK_COLORS;

export function colorsFor(scheme: "light" | "dark"): AppColors {
  return scheme === "light" ? LIGHT_COLORS : DARK_COLORS;
}

// 🔧 الهوك اللي المفروض كل ملف يتحول يستخدمه بدل الاستيراد الثابت.
// accentBlue هنا بقت تمثّل "لون التمييز المختار من المستخدم" (مش
// أزرق ثابت بالضرورة) -- سيبنا الاسم زي ما هو عشان أي ملف اتحوّل
// خلاص يفضل شغال من غير تعديل، بس القيمة الفعلية بترجع من AccentContext.
export function useColors(): AppColors {
  const { scheme } = useTheme();
  const { accentColor, ready } = useAccent();
  const base = colorsFor(scheme);
  return ready ? { ...base, accentBlue: accentColor } : base;
}

// النمط القديم -- ثابت على Dark دايمًا، لسه شغال لأي ملف مش اتحوّل بعد.
export const COLORS = DARK_COLORS;
