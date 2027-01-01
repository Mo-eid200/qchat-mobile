import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import React from "react";
import { StyleSheet } from "react-native";
import { TextInput } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import type { SessionItem } from "../../types/sidebar";
import type { Anchor } from "../PopoverMenu";
import SessionRow from "./SessionRow";

export default function ChatsSection({
  title,
  sessions,
  activeSessionId,
  accentColor,
  search,
  onSearchChange,
  onOpenSession,
  onNewChat,
  onSessionLongPress,
}: {
  title: string;
  sessions: SessionItem[];
  activeSessionId: string | null;
  accentColor: string;
  search: string;
  onSearchChange: (v: string) => void;
  onOpenSession: (id: string) => void;
  onNewChat: () => void;
  onSessionLongPress?: (session: SessionItem, anchor: Anchor) => void;
}) {
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const { t } = useTranslation();
  const colors = useColors();

  const filtered = sessions.filter((s) => s.title.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <View>
      {/* ✅ Removed the redundant "+" New Chat button that was here
          — same handler as the main "New chat" scope button up top,
          duplicated in a second spot (matching the web's identical
          fix). */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { fontFamily: fontSemibold, color: colors.textMuted }]}>{title}</Text>
      </View>

      <View style={[styles.searchBox, { backgroundColor: `${colors.textPrimary}08` }]}>
        <Feather name="search" size={moderateScale(13)} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          placeholder={t("sidebar_search_chats")}
          placeholderTextColor={colors.textDisabled}
          style={[styles.searchInput, { fontFamily: fontRegular, color: colors.textSecondary }]}
        />
      </View>

      <View style={{ gap: moderateScale(1) }}>
        {filtered.length === 0 ? (
          <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>{t("sidebar_no_chats")}</Text>
        ) : (
          filtered.map((s) => (
            <SessionRow
              key={s.id}
              session={s}
              active={s.id === activeSessionId}
              accentColor={accentColor}
              onPress={() => onOpenSession(s.id)}
              onLongPress={onSessionLongPress ? (anchor) => onSessionLongPress(s, anchor) : undefined}
            />
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(8),
    marginBottom: moderateScale(6),
  },
  headerTitle: {
    fontSize: moderateScale(11),
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  addBtn: {
    width: moderateScale(20),
    height: moderateScale(20),
    marginRight: moderateScale(28),
    borderRadius: moderateScale(6),
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(6),
    borderRadius: moderateScale(8),
    paddingHorizontal: moderateScale(8),
    height: moderateScale(30),
    marginHorizontal: moderateScale(8),
    marginBottom: moderateScale(8),
  },
  searchInput: {
    flex: 1,
    fontSize: moderateScale(12.5),
    textAlignVertical: "center",
    includeFontPadding: false,
    paddingVertical: 0,
  },
  empty: { fontSize: moderateScale(12), paddingHorizontal: moderateScale(8), paddingVertical: moderateScale(6) },
});
