import { useMemo } from "react";
import { useViewer } from "../../context/ViewerContext";
import { Linking, StyleSheet, View } from "react-native";
import Markdown from "react-native-markdown-display";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { fontFor, isArabicText } from "../../lib/fonts";
import CodeBlock from "./CodeBlock";

// 🔧 نفس فكرة الموقع بالظبط -- بنقسّم النص عند بلوكات الكود (```...```)
// ونعرض كل جزء بمكوّنه المناسب (CodeBlock للكود، Markdown للباقي).
function splitCodeBlocks(content: string): { type: "text" | "code"; value: string; language: string }[] {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return parts
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("```")) {
        const inner = part.replace(/```/g, "").trim();
        const firstLine = inner.split("\n")[0];
        const isLanguageMarked = /^[a-z0-9+-]+$/i.test(firstLine);
        return {
          type: "code" as const,
          language: isLanguageMarked ? firstLine : "",
          value: isLanguageMarked ? inner.split("\n").slice(1).join("\n") : inner,
        };
      }
      return { type: "text" as const, value: part, language: "" };
    });
}

export default function MarkdownContent({
  content,
  onOpenArtifact,
}: {
  content: string;
  onOpenArtifact?: (code: string, language: string) => void;
}) {
  const colors = useColors();
  const isArabic = isArabicText(content);
  // replies read like the website: PT Serif, and Noto Naskh for Arabic
  const bodyFont = isArabic ? "NotoNaskhArabic_400Regular" : "PTSerif_400Regular";
  const boldFont = isArabic ? "NotoNaskhArabic_700Bold" : "PTSerif_700Bold";
  // headings, tables and inline code keep the clean sans face
  const uiBold = fontFor(isArabic ? "ar" : "en", "bold");
  const uiRegular = fontFor(isArabic ? "ar" : "en", "regular");
  const replyInk = colors.bg === "#0a0a0b" ? "#ebe8e2" : colors.textPrimary;

  const parts = useMemo(() => splitCodeBlocks(content), [content]);

  const markdownStyles = useMemo(
    () => ({
      body: {
        color: replyInk,
        fontFamily: bodyFont,
        fontSize: moderateScale(16.5, 0.3),
        lineHeight: moderateScale(isArabic ? 31 : 28.5, 0.3),
        textAlign: isArabic ? ("right" as const) : ("left" as const),
        writingDirection: isArabic ? ("rtl" as const) : ("ltr" as const),
      },
      paragraph: { marginTop: 0, marginBottom: moderateScale(12) },
      bullet_list: { marginBottom: moderateScale(8) },
      ordered_list: { marginBottom: moderateScale(8) },
      list_item: { marginBottom: moderateScale(4) },
      strong: { fontFamily: boldFont, color: colors.textPrimary, fontWeight: "normal" as const },
      em: { fontStyle: "italic" as const },
      link: { color: colors.accentBlue, textDecorationLine: "underline" as const },
      // 🔧 نفس خط باقي الرد بالظبط (bodyFont) -- التمييز بصريًا
      // بس باللون والخلفية، زي الموقع بالظبط، مش بتغيير نوع الخط.
      code_inline: {
        backgroundColor: `${colors.textPrimary}14`,
        color: colors.accentBlue,
        fontFamily: bodyFont,
        fontSize: moderateScale(13),
        paddingHorizontal: 4,
        borderRadius: 4,
      },
      blockquote: {
        borderLeftWidth: 3,
        borderLeftColor: `${colors.accentBlue}66`,
        paddingLeft: moderateScale(10),
        opacity: 0.85,
      },
      heading1: { fontFamily: uiBold, color: colors.textPrimary, fontSize: moderateScale(20), marginTop: moderateScale(6), marginBottom: moderateScale(6) },
      heading2: { fontFamily: uiBold, color: colors.textPrimary, fontSize: moderateScale(18), marginTop: moderateScale(6), marginBottom: moderateScale(4) },
      heading3: { fontFamily: uiBold, color: colors.textPrimary, fontSize: moderateScale(16), marginTop: moderateScale(6), marginBottom: moderateScale(4) },
      table: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginVertical: moderateScale(6) },
      th: { padding: moderateScale(6), backgroundColor: `${colors.textPrimary}0d`, fontFamily: uiBold },
      td: { padding: moderateScale(6), borderColor: colors.border, fontFamily: uiRegular, fontSize: moderateScale(14) },
      hr: { backgroundColor: colors.border, height: StyleSheet.hairlineWidth },
    }),
    [colors, bodyFont, boldFont, uiBold, uiRegular, isArabic, replyInk]
  );

  const viewer = useViewer();
  return (
    <View>
      {parts.map((part, i) =>
        part.type === "code" ? (
          <CodeBlock key={i} code={part.value} language={part.language} onOpenArtifact={onOpenArtifact} />
        ) : (
          <Markdown
            key={i}
            style={markdownStyles as any}
            onLinkPress={(url) => {
              // web links open in the app's own viewer; mail / phone links in their apps
              if (/^https?:\/\//i.test(url)) viewer.open(url);
              else Linking.openURL(url).catch(() => {});
              return false;
            }}
          >
            {part.value}
          </Markdown>
        )
      )}
    </View>
  );
}
