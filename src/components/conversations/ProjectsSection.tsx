import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { Ionicons } from "@/components/ink";
import React, { useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { TextInput } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import { getStoredToken } from "../../lib/api/authStorage";
import { getChatSessionMessages } from "../../lib/api/chatSessions";
import { deleteProjectFolder, renameProjectFolder } from "../../lib/api/chatFolders";
import { shareChatsAsDocx } from "../../lib/exportChatsDocx";
import type { ProjectFolder, SessionItem } from "../../types/sidebar";
import type { Anchor } from "../PopoverMenu";
import Collapsible from "./Collapsible";
import ConfirmSheet from "./ConfirmSheet";
import InputPromptSheet from "./InputPromptSheet";
import ProjectActionsSheet from "./ProjectActionsSheet";
import SessionRow from "./SessionRow";

export default function ProjectsSection({
  folders,
  activeSessionId,
  accentColor,
  onCreateFolder,
  onOpenSession,
  onNewChatInFolder,
  onFoldersChanged,
  onSessionLongPress,
}: {
  folders: ProjectFolder[];
  activeSessionId: string | null;
  accentColor: string;
  onCreateFolder: (title: string) => void;
  onOpenSession: (id: string) => void;
  onNewChatInFolder: (folderId: string) => void;
  // 🔧 بتتنادى بعد Rename/Delete ناجح -- عشان ConversationsPanel يعيد
  // جلب القائمة الحقيقية (بدل ما ProjectsSection تحتفظ بنسخة محلية
  // منفصلة ممكن تلخبط).
  onFoldersChanged: () => void;
  onSessionLongPress?: (session: SessionItem, anchor: Anchor) => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const [menuTarget, setMenuTarget] = useState<ProjectFolder | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<Anchor | null>(null);
  const [renameTarget, setRenameTarget] = useState<ProjectFolder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectFolder | null>(null);
  const rowRefs = useRef<Record<string, View | null>>({});

  function toggle(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openCreate() {
    setNewTitle("");
    setCreating(true);
  }

  function submitCreate() {
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setCreating(false);
      return;
    }
    onCreateFolder(trimmed);
    setCreating(false);
    setNewTitle("");
  }

  function openMenu(folder: ProjectFolder) {
    rowRefs.current[folder.id]?.measureInWindow((x, y, width, height) => {
      setMenuAnchor({ x, y, width, height });
      setMenuTarget(folder);
    });
  }

  // 🔧 مفيش endpoint مشاركة حقيقي في الباك إند لحد دلوقتي -- بدل
  // كده بنجيب رسايل كل محادثة جوه المشروع، ونعمل ملف Word واحد فيهم
  // كلهم، ونفتح قائمة مشاركة النظام الأصلية عليه.
  async function handleShare(folder: ProjectFolder) {
    const token = await getStoredToken();
    if (!token) return;

    const chats = folder.chats ?? [];
    const sections = await Promise.all(
      chats.map(async (chat) => ({
        title: chat.title,
        messages: await getChatSessionMessages(token, chat.id),
      }))
    );

    await shareChatsAsDocx(folder.title, sections);
  }

  async function handleRename(title: string) {
    if (!renameTarget) return;
    const token = await getStoredToken();
    if (token) {
      const success = await renameProjectFolder(token, renameTarget.id, title);
      if (success) onFoldersChanged();
    }
    setRenameTarget(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const token = await getStoredToken();
    if (!token) return;
    const success = await deleteProjectFolder(token, deleteTarget.id);
    if (success) onFoldersChanged();
    setDeleteTarget(null);
  }

  return (
    <View>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { fontFamily: fontSemibold, color: colors.textMuted }]}>{t("sidebar_projects")}</Text>
        <Pressable onPress={creating ? submitCreate : openCreate} hitSlop={10} style={styles.addBtn}>
          <Feather name={creating ? "check" : "plus"} size={moderateScale(14)} color={colors.accentBlue} />
        </Pressable>
      </View>

      <Collapsible open={creating} maxHeight={moderateScale(44)}>
        <View style={styles.createRow}>
          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder={t("sidebar_project_name_placeholder")}
            placeholderTextColor={colors.textDisabled}
            style={[styles.createInput, { fontFamily: fontRegular, color: colors.textPrimary, backgroundColor: `${colors.textPrimary}0F` }]}
            autoFocus={creating}
            onSubmitEditing={submitCreate}
            returnKeyType="done"
          />
        </View>
      </Collapsible>

      {folders.length === 0 ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>{t("sidebar_no_projects")}</Text>
      ) : (
        folders.map((folder) => {
          const isOpen = openIds.has(folder.id);
          const childrenCount = (folder.chats?.length ?? 0) + 1;

          return (
            <View key={folder.id}>
              <Pressable
                ref={(el) => {
                  rowRefs.current[folder.id] = el;
                }}
                onPress={() => toggle(folder.id)}
                onLongPress={() => openMenu(folder)}
                delayLongPress={280}
                style={styles.folderRow}
              >
                {/* 🔧 أيقونة المجلد بتتغيّر شكلها -- مفتوحة/مقفولة حسب
                    الحالة الفعلية (Ionicons عندها الشكلين، Feather مالهاش). */}
                <Ionicons
                  name={isOpen ? "folder-open" : "folder"}
                  size={moderateScale(14)}
                  color={colors.textMuted}
                />
                <Text style={[styles.folderTitle, { fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={1}>
                  {folder.title}
                </Text>
                <Feather
                  name="chevron-right"
                  size={moderateScale(13)}
                  color={colors.accentBlue}
                  style={{ transform: [{ rotate: isOpen ? "90deg" : "0deg" }] }}
                />
              </Pressable>

              <Collapsible open={isOpen} maxHeight={childrenCount * moderateScale(34) + 8}>
                <View style={styles.folderChildren}>
                  <Pressable onPress={() => onNewChatInFolder(folder.id)} style={styles.newChatRow}>
                    <Feather name="plus-circle" size={moderateScale(13)} color={colors.accentBlue} />
                    <Text style={[styles.newChatLabel, { fontFamily: fontRegular, color: colors.accentBlue }]}>
                      {t("sidebar_new_chat_in_project")}
                    </Text>
                  </Pressable>

                  {(folder.chats ?? []).map((s) => (
                    <SessionRow
                      key={s.id}
                      session={s}
                      active={s.id === activeSessionId}
                      accentColor={accentColor}
                      onPress={() => onOpenSession(s.id)}
                      onLongPress={onSessionLongPress ? (anchor) => onSessionLongPress(s, anchor) : undefined}
                    />
                  ))}
                </View>
              </Collapsible>
            </View>
          );
        })
      )}

      <ProjectActionsSheet
        visible={!!menuTarget}
        onClose={() => setMenuTarget(null)}
        anchor={menuAnchor}
        onShare={() => menuTarget && handleShare(menuTarget)}
        onRename={() => menuTarget && setRenameTarget(menuTarget)}
        onDelete={() => menuTarget && setDeleteTarget(menuTarget)}
      />

      <InputPromptSheet
        visible={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title={t("sidebar_rename_project_title")}
        placeholder={t("sidebar_project_name_placeholder")}
        initialValue={renameTarget?.title ?? ""}
        confirmLabel={t("prompt_save")}
        onConfirm={handleRename}
      />

      <ConfirmSheet
        visible={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t("sidebar_delete_project_title")}
        message={t("sidebar_delete_project_message")}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: moderateScale(8), marginBottom: moderateScale(6) },
  headerTitle: { fontSize: moderateScale(11), letterSpacing: 0.6, textTransform: "uppercase" },
  addBtn: { width: moderateScale(20), height: moderateScale(20), marginRight: moderateScale(28), borderRadius: moderateScale(6), alignItems: "center", justifyContent: "center" },
  createRow: { paddingHorizontal: moderateScale(8), paddingBottom: moderateScale(8) },
  createInput: {
    borderRadius: moderateScale(8),
    paddingHorizontal: moderateScale(10),
    height: moderateScale(32),
    fontSize: moderateScale(12.5),
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  folderRow: { flexDirection: "row", alignItems: "center", gap: moderateScale(8), height: moderateScale(32), paddingLeft: moderateScale(8), paddingRight: moderateScale(28) },
  folderTitle: { flex: 1, fontSize: moderateScale(12.5) },
  folderChildren: { paddingLeft: moderateScale(20) },
  newChatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(6),
    height: moderateScale(32),
    paddingHorizontal: moderateScale(8),
  },
  newChatLabel: { fontSize: moderateScale(12.5), fontWeight: "600" },
  empty: { fontSize: moderateScale(12), paddingHorizontal: moderateScale(8), paddingVertical: moderateScale(6) },
});
