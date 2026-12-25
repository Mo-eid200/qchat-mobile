import * as Clipboard from "expo-clipboard";
import { select } from "../../lib/haptics";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { fontFor, isArabicText } from "../../lib/fonts";
import type { Anchor } from "../PopoverMenu";
import MessageActionsSheet from "./MessageActionsSheet";
import MessageMedia from "./MessageMedia";
import type { ChatFile } from "../../types/chat";

export default function UserMessageBubble({
  text,
  createdAt,
  onEdit,
  images,
  files,
}: {
  text: string;
  images?: string[];
  files?: ChatFile[];
  createdAt: number;
  onEdit?: () => void;
}) {
  const colors = useColors();
  // 🔧 الخط والاتجاه هنا بيتحددوا من *محتوى الرسالة نفسها*، مش من
  // لغة الواجهة الحالية -- لو المستخدم كتب عربي والواجهة إنجليزي،
  // الرسالة دي بس هتاخد خط واتجاه عربي صح.
  const isArabic = isArabicText(text);
  const fontRegular = fontFor(isArabic ? "ar" : "en", "regular");
  const [menuOpen, setMenuOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const wrapRef = useRef<View>(null);

  function openMenu() {
    select();
    wrapRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
      setMenuOpen(true);
    });
  }

  const timestampLabel = new Date(createdAt).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <View style={styles.row}>
      <MessageMedia images={images} files={files} align="end" />
      {!!text && (
      <Pressable
        ref={wrapRef}
        onLongPress={openMenu}
        delayLongPress={280}
        style={[
          styles.bubble,
          colors.bg === "#0a0a0b"
            ? { backgroundColor: "#1b1b1e", borderColor: "rgba(255,255,255,0.05)" }
            : { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Text
          style={[
            styles.text,
            { color: colors.bg === "#0a0a0b" ? "#f3f1ec" : colors.textPrimary, fontFamily: fontRegular, textAlign: isArabic ? "right" : "left", writingDirection: isArabic ? "rtl" : "ltr" },
          ]}
        >
          {text}
        </Text>
      </Pressable>
      )}

      <MessageActionsSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        anchor={anchor}
        timestampLabel={timestampLabel}
        onEdit={onEdit}
        onCopy={() => Clipboard.setStringAsync(text)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "flex-end",
    marginBottom: moderateScale(14),
    paddingHorizontal: moderateScale(4),
  },
  bubble: {
    maxWidth: "85%",
    borderRadius: 20,
    borderBottomRightRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  text: {
    fontSize: moderateScale(15, 0.3),
    lineHeight: moderateScale(24, 0.3),
  },
});
