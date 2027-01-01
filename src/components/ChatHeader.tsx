import { useTheme } from "../context/ThemeContext";
import { Feather } from "@/components/ink";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GoldQLogo } from "./GoldQLogo";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { RADIUS_LG, SPACE_MD, SPACE_SM } from "../constants/sizes";
import { useAppFont } from "../lib/useAppFont";
import NewChatIcon from "./icons/NewChatIcon";
import type { Anchor } from "./PopoverMenu";
import SessionMenuSheet from "./SessionMenuSheet";

export default function ChatHeader({
  title,
  hasSession = false,
  isStarred = false,
  onNewChat,
  onShare,
  onRename,
  onToggleStar,
  onAddToProject,
  onDelete,
  onHeightChange,
  usageSlot,
}: {
  title?: string;
  hasSession?: boolean;
  isStarred?: boolean;
  onNewChat?: () => void;
  onShare?: () => void;
  onRename?: () => void;
  onToggleStar?: () => void;
  onAddToProject?: () => void;
  onDelete?: () => void;
  onHeightChange?: (height: number) => void;
  /** the usage ring, shown before the new-chat button */
  usageSlot?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const fontBold = useAppFont("bold");
  const colors = useColors();
  const { scheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<Anchor | null>(null);
  const dotsBtnRef = useRef<View>(null);

  // The QChat wordmark is always in the header (on the welcome screen too);
  // it fades in once when the screen opens.
  const titleOpacity = useSharedValue(0);
  useEffect(() => {
    titleOpacity.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, []);
  const titleAnimStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));

  function openMenu() {
    dotsBtnRef.current?.measureInWindow((x, y, width, height) => {
      setMenuAnchor({ x, y, width, height });
      setMenuOpen(true);
    });
  }

  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top + verticalScale(6), backgroundColor: colors.surface },
      ]}
      onLayout={(e) => onHeightChange?.(e.nativeEvent.layout.height)}
    >
      <View style={styles.titleArea}>
        <Animated.View style={titleAnimStyle}>
          <GoldQLogo size={28} chatColor={colors.textPrimary} onLight={scheme === "light"} />
        </Animated.View>
      </View>

      <View style={styles.actions}>
        {usageSlot}
        <Pressable
          style={styles.iconBtn}
          onPress={onNewChat}
          hitSlop={10}
          android_ripple={{ color: `${colors.textPrimary}14`, borderless: true, radius: moderateScale(22) }}
        >
          <NewChatIcon size={moderateScale(20)} color={colors.textSecondary} />
        </Pressable>

        {hasSession && (
          <Pressable
            ref={dotsBtnRef}
            style={styles.iconBtn}
            onPress={openMenu}
            hitSlop={10}
            android_ripple={{ color: `${colors.textPrimary}14`, borderless: true, radius: moderateScale(22) }}
          >
            <Feather name="more-vertical" size={moderateScale(20)} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <SessionMenuSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        anchor={menuAnchor}
        isStarred={isStarred}
        onShare={onShare}
        onRename={onRename}
        onToggleStar={onToggleStar}
        onAddToProject={onAddToProject}
        onDelete={onDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACE_MD,
    paddingBottom: SPACE_SM,
    borderBottomLeftRadius: RADIUS_LG,
    borderBottomRightRadius: RADIUS_LG,
    zIndex: 20,
  },
  titleArea: { flex: 1, paddingRight: SPACE_SM },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(4),
  },
  iconBtn: {
    width: moderateScale(36),
    height: moderateScale(36),
    alignItems: "center",
    justifyContent: "center",
  },
});
