import { useMemo } from "react";
import { useViewer } from "../../context/ViewerContext";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import Markdown from "react-native-markdown-display";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { fontFor, isArabicText } from "../../lib/fonts";
import CodeBlock from "./CodeBlock";
import { Text } from "../ui/AppText";
import { inline } from "../emoji";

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

/** the plain text inside a markdown node, to tell which way it reads */
function nodeText(node: any): string {
  if (!node) return "";
  if (typeof node.content === "string" && node.content) return node.content;
  return Array.isArray(node.children) ? node.children.map(nodeText).join("") : "";
}

/** reads right-to-left when its first real letter is Arabic (like a browser's dir="auto") */
function startsArabic(text: string, fallback: boolean): boolean {
  const m = text.match(/[A-Za-z\u00C0-\u024F\u0600-\u06FF\u0750-\u077F]/);
  return m ? /[\u0600-\u06FF\u0750-\u077F]/.test(m[0]) : fallback;
}

export default function MarkdownContent({
  content,
  onOpenArtifact,
  playEmoji = false,
}: {
  content: string;
  /** the reply has just been written: its emoji move once */
  playEmoji?: boolean;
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
  const headingBase = {
    fontFamily: uiBold,
    color: colors.textPrimary,
    marginTop: moderateScale(10),
    marginBottom: moderateScale(6),
    textAlign: isArabic ? ("right" as const) : ("left" as const),
    writingDirection: isArabic ? ("rtl" as const) : ("ltr" as const),
    justifyContent: isArabic ? ("flex-end" as const) : ("flex-start" as const),
  };

  // wide tables scroll sideways instead of squeezing every column.
  // Each paragraph / heading follows its own language: an English line
  // inside an Arabic reply reads left-to-right, and the other way round.
  const rules = useMemo(
    () => ({
      // emoji are alive in the reply's own words, never in links or code
      text: (node: any, _children: any, parent: any[], styles: any, inherited: any = {}) => {
        const style = [inherited, styles.text];
        const size = StyleSheet.flatten(style)?.fontSize ?? moderateScale(16.5, 0.3);
        const inLink = parent?.some((p) => p.type === "link" || p.type === "blocklink");
        return (
          <Text key={node.key} style={style}>
            {inLink ? node.content : inline(node.content, size, playEmoji)}
          </Text>
        );
      },
      textgroup: (node: any, children: any, _parent: any, styles: any) => {
        const ar = startsArabic(nodeText(node), isArabic);
        return (
          <Text
            key={node.key}
            style={[styles.textgroup, { textAlign: ar ? "right" : "left", writingDirection: ar ? "rtl" : "ltr" }]}
          >
            {children}
          </Text>
        );
      },
      paragraph: (node: any, children: any, _parent: any, styles: any) => {
        const ar = startsArabic(nodeText(node), isArabic);
        return (
          <View key={node.key} style={[styles._VIEW_SAFE_paragraph, { justifyContent: ar ? "flex-end" : "flex-start" }]}>
            {children}
          </View>
        );
      },
      table: (node: any, children: any, _parent: any, styles: any) => (
        <ScrollView
          key={node.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginVertical: moderateScale(8), transform: isArabic ? [{ scaleX: -1 }] : undefined }}
          contentContainerStyle={{ transform: isArabic ? [{ scaleX: -1 }] : undefined }}
        >
          <View style={styles._VIEW_SAFE_table}>{children}</View>
        </ScrollView>
      ),
    }),
    [isArabic, playEmoji]
  );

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
      // Arabic: short lines sit on the right too (the library lays paragraphs
      // and headings out as rows that start on the left)
      paragraph: { marginTop: 0, marginBottom: moderateScale(12), justifyContent: isArabic ? ("flex-end" as const) : ("flex-start" as const) },
      textgroup: {
        textAlign: isArabic ? ("right" as const) : ("left" as const),
        writingDirection: isArabic ? ("rtl" as const) : ("ltr" as const),
      },
      bullet_list: { marginBottom: moderateScale(8) },
      ordered_list: { marginBottom: moderateScale(8) },
      // Arabic lists: the bullet / number sits on the right, before the text
      list_item: { marginBottom: moderateScale(4), flexDirection: isArabic ? ("row-reverse" as const) : ("row" as const) },
      bullet_list_icon: {
        color: colors.textMuted,
        marginLeft: isArabic ? moderateScale(8) : 0,
        marginRight: isArabic ? 0 : moderateScale(8),
        fontSize: moderateScale(16.5, 0.3),
        lineHeight: moderateScale(isArabic ? 31 : 28.5, 0.3),
      },
      ordered_list_icon: {
        color: colors.textMuted,
        fontFamily: uiRegular,
        marginLeft: isArabic ? moderateScale(8) : 0,
        marginRight: isArabic ? 0 : moderateScale(8),
        lineHeight: moderateScale(isArabic ? 31 : 28.5, 0.3),
      },
      bullet_list_content: { flex: 1 },
      ordered_list_content: { flex: 1 },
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
      // a quote: a quiet tinted panel with an accent edge on the reading side
      // (the library's default is a light grey box, unreadable in dark mode)
      blockquote: {
        backgroundColor: `${colors.textPrimary}0A`,
        borderColor: `${colors.accentBlue}88`,
        borderLeftWidth: isArabic ? 0 : 3,
        borderRightWidth: isArabic ? 3 : 0,
        borderRadius: 10,
        marginLeft: 0,
        marginVertical: moderateScale(8),
        paddingHorizontal: moderateScale(12),
        paddingTop: moderateScale(10),
        paddingBottom: moderateScale(0),
        color: colors.textSecondary,
      },
      heading1: { ...headingBase, fontSize: moderateScale(21), lineHeight: moderateScale(isArabic ? 34 : 28) },
      heading2: { ...headingBase, fontSize: moderateScale(18.5), lineHeight: moderateScale(isArabic ? 31 : 25) },
      heading3: { ...headingBase, fontSize: moderateScale(16.5), lineHeight: moderateScale(isArabic ? 28 : 23) },
      heading4: { ...headingBase, fontSize: moderateScale(15.5), lineHeight: moderateScale(isArabic ? 27 : 22) },
      table: { borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, borderRadius: 10, overflow: "hidden" as const },
      tr: { flexDirection: isArabic ? ("row-reverse" as const) : ("row" as const), borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
      th: { width: moderateScale(140), padding: moderateScale(8), backgroundColor: `${colors.textPrimary}0d`, fontFamily: uiBold, fontSize: moderateScale(13.5), color: colors.textPrimary },
      td: { width: moderateScale(140), padding: moderateScale(8), fontFamily: uiRegular, fontSize: moderateScale(13.5), lineHeight: moderateScale(20) },
      hr: { backgroundColor: colors.border, height: StyleSheet.hairlineWidth },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            rules={rules as any}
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
