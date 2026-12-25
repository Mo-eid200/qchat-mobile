import { Feather } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { useTranslation } from "../i18n/useTranslation";
import { useSessionsQuery, useFoldersQuery, useSidebarMutations } from "../hooks/useSidebarQueries";
import { getStoredToken } from "../lib/api/authStorage";
import { getChatSessionMessages } from "../lib/api/chatSessions";
import { shareChatsAsDocx } from "../lib/exportChatsDocx";
import type { SessionItem } from "../types/sidebar";
import type { Anchor } from "./PopoverMenu";
import AddToProjectSheet from "./conversations/AddToProjectSheet";
import AgentsSection from "./conversations/AgentsSection";
import ChatsSection from "./conversations/ChatsSection";
import ConfirmSheet from "./conversations/ConfirmSheet";
import InputPromptSheet from "./conversations/InputPromptSheet";
import MembersSection from "./conversations/MembersSection";
import ProjectsSection from "./conversations/ProjectsSection";
import ScopeButton, { useScopeAccentColor } from "./conversations/ScopeButton";
import ScopeSwitcher from "./conversations/ScopeSwitcher";
import SessionMenuSheet from "./SessionMenuSheet";
import WorkspacePickerSheet from "./conversations/WorkspacePickerSheet";

type Section = "chats" | "projects" | "agents" | "members";

export default function ConversationsPanel({
  bottomInset = 0,
  activeSessionId: activeSessionIdProp,
  onSelectSession,
  onNewChat: onNewChatProp,
  onNewChatInFolder: onNewChatInFolderProp,
}: {
  bottomInset?: number;
  activeSessionId?: string | null;
  onSelectSession?: (sessionId: string) => void;
  onNewChat?: () => void;
  onNewChatInFolder?: (folderId: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const colors = useColors();
  const { activeAgentId, activeAgentName, clearActiveAgent } = useAgentRuntime();
  const { workspaces, activeWorkspace, setActiveWorkspaceId } = useWorkspace();

  // follows the active space, so the panel and the chat never disagree
  const [environment, setEnvironment] = useState<"personal" | "workspace">(activeWorkspace ? "workspace" : "personal");
  const [activeSection, setActiveSection] = useState<Section>("chats");
  const [search, setSearch] = useState("");

  const [workspacePickerOpen, setWorkspacePickerOpen] = useState(false);
  const [menuTarget, setMenuTarget] = useState<SessionItem | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<Anchor | null>(null);
  const [renameTarget, setRenameTarget] = useState<SessionItem | null>(null);
  const [addToProjectTarget, setAddToProjectTarget] = useState<SessionItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SessionItem | null>(null);

  const accentColor = useScopeAccentColor(environment, activeAgentId ? "agent" : "chat");
  const projectsAccentColor = useScopeAccentColor(environment, "project");
  const currentWorkspaceId = environment === "workspace" ? activeWorkspace?.id ?? null : null;

  // 🔧 React Query -- كاش حقيقي، جلب تلقائي عند تغيير agent/workspace،
  // وmutations بتحديث فوري متأصّل في المكتبة نفسها (مش يدوي).
  // Workspace tab with no workspace: show the empty state, never the
  // personal chats under a "Workspace" heading
  const noWorkspace = environment === "workspace" && !activeWorkspace;
  const sessionsQuery = useSessionsQuery(activeAgentId, currentWorkspaceId, !noWorkspace);
  const foldersQuery = useFoldersQuery(activeAgentId, currentWorkspaceId, !noWorkspace);
  const mutations = useSidebarMutations(activeAgentId, currentWorkspaceId);

  const sessions = noWorkspace ? [] : sessionsQuery.data ?? [];
  const folders = noWorkspace ? [] : foldersQuery.data ?? [];

  const contentFade = useSharedValue(1);
  useEffect(() => {
    contentFade.value = 0.4;
    contentFade.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.ease) });
  }, [environment]);
  const contentFadeStyle = useAnimatedStyle(() => ({ opacity: contentFade.value }));

  function handleChangeEnvironment(env: "personal" | "workspace") {
    setEnvironment(env);
    setActiveSection("chats");
    if (env === "personal") setActiveWorkspaceId(null);
    else if (!activeWorkspace && workspaces[0]) setActiveWorkspaceId(workspaces[0].id);
  }

  // 🔧 حل مشكلة التوقيت (Race Condition) -- لو المستخدم دوس على
  // "Workspace" *قبل* ما قائمة الـ workspaces توصل من السيرفر بعد،
  // مكانش بيتحدد أي Workspace ومكانش يعرض بيانات شخصية بالغلط. دلوقتي
  // بنستنى القائمة توصل فعليًا (مهما كان توقيت الضغط) ونختار أول
  // واحدة تلقائي وقتها.
  useEffect(() => {
    if (environment === "workspace" && !activeWorkspace && workspaces.length > 0) {
      setActiveWorkspaceId(workspaces[0].id);
    }
  }, [environment, activeWorkspace, workspaces]);

  function handleNewChat() {
    if (activeAgentId) clearActiveAgent();
    setActiveSection("chats");
    onNewChatProp?.();
  }

  function handleOpenSession(id: string) {
    onSelectSession?.(id);
  }

  function handleSessionLongPress(session: SessionItem, anchor: Anchor) {
    setMenuAnchor(anchor);
    setMenuTarget(session);
  }

  async function handleShareTarget() {
    if (!menuTarget) return;
    const token = await getStoredToken();
    if (!token) return;
    const msgs = await getChatSessionMessages(token, menuTarget.id);
    await shareChatsAsDocx(menuTarget.title, [
      { title: menuTarget.title, messages: msgs.map((m) => ({ role: m.role, text: m.text })) },
    ]);
  }

  function handleToggleStarTarget() {
    if (!menuTarget) return;
    mutations.toggleStar(menuTarget.id, !menuTarget.starred);
  }

  function handleRenameConfirm(title: string) {
    if (!renameTarget) return;
    mutations.renameSession(renameTarget.id, title);
    setRenameTarget(null);
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    const wasActive = deleteTarget.id === activeSessionIdProp;
    mutations.deleteSession(deleteTarget.id);
    setDeleteTarget(null);
    if (wasActive) onNewChatProp?.();
  }

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <ScopeSwitcher
        environment={environment}
        onChangeEnvironment={handleChangeEnvironment}
        activeWorkspace={activeWorkspace}
        onPressWorkspaceName={() => setWorkspacePickerOpen(true)}
      />

      <Animated.ScrollView
        style={[styles.scrollFlex, contentFadeStyle]}
        contentContainerStyle={[styles.scroll, { paddingBottom: verticalScale(16) }]}
        showsVerticalScrollIndicator={false}
      >
        {noWorkspace ? (
          <View style={[styles.emptyWs, { backgroundColor: colors.surfaceFloating, borderColor: colors.border }]}>
            <Feather name="briefcase" size={moderateScale(20)} color={colors.textSecondary} />
            <Text style={[styles.emptyWsTitle, { color: colors.textPrimary }]}>{t("ws_empty_title")}</Text>
            <Text style={[styles.emptyWsBody, { color: colors.textMuted }]}>{t("ws_empty_body")}</Text>
            <Pressable onPress={() => setWorkspacePickerOpen(true)} style={styles.emptyWsBtn}>
              <Text style={styles.emptyWsBtnText}>{t("ws_empty_create")}</Text>
            </Pressable>
          </View>
        ) : (
        <>
        <ScopeButton
          icon={<Feather name="edit" size={moderateScale(14)} color={accentColor} />}
          title={t("sidebar_new_chat")}
          active={activeSection === "chats" && !activeAgentId}
          tone="chat"
          environment={environment}
          onPress={handleNewChat}
        />

        <View style={styles.section}>
          <ProjectsSection
            folders={folders}
            activeSessionId={activeSessionIdProp ?? null}
            accentColor={projectsAccentColor}
            onCreateFolder={mutations.createFolder}
            onOpenSession={handleOpenSession}
            onNewChatInFolder={onNewChatInFolderProp ?? (() => {})}
            onFoldersChanged={mutations.invalidate}
            onSessionLongPress={handleSessionLongPress}
          />
        </View>

        <View style={styles.section}>
          <AgentsSection environment={environment} />
        </View>

        {environment === "workspace" && (
          <View style={styles.section}>
            <MembersSection />
          </View>
        )}

        <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

        <View style={styles.section}>
          <ChatsSection
            title={
              activeAgentId
                ? `${activeAgentName ?? "Agent"} ${t("sidebar_agent_chats_suffix")}`
                : environment === "workspace"
                  ? t("sidebar_workspace_chats_title")
                  : t("sidebar_chats_title")
            }
            sessions={sessions}
            activeSessionId={activeSessionIdProp ?? null}
            accentColor={accentColor}
            search={search}
            onSearchChange={setSearch}
            onOpenSession={handleOpenSession}
            onNewChat={handleNewChat}
            onSessionLongPress={handleSessionLongPress}
          />
        </View>
        </>
        )}
      </Animated.ScrollView>

      <SessionMenuSheet
        visible={!!menuTarget}
        onClose={() => setMenuTarget(null)}
        anchor={menuAnchor}
        isStarred={!!menuTarget?.starred}
        onShare={handleShareTarget}
        onRename={() => setRenameTarget(menuTarget)}
        onToggleStar={handleToggleStarTarget}
        onAddToProject={() => setAddToProjectTarget(menuTarget)}
        onDelete={() => setDeleteTarget(menuTarget)}
      />

      <InputPromptSheet
        visible={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title={t("sidebar_rename_chat_title")}
        placeholder={t("sidebar_chat_name_placeholder")}
        initialValue={renameTarget?.title ?? ""}
        confirmLabel={t("prompt_save")}
        onConfirm={handleRenameConfirm}
      />

      <AddToProjectSheet
        visible={!!addToProjectTarget}
        onClose={() => setAddToProjectTarget(null)}
        sessionId={addToProjectTarget?.id ?? null}
        agentId={activeAgentId}
        workspaceId={currentWorkspaceId}
        onMoved={mutations.invalidate}
      />

      <ConfirmSheet
        visible={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={t("session_menu_delete")}
        message={t("sidebar_delete_chat_message")}
        onConfirm={handleDeleteConfirm}
      />

      <WorkspacePickerSheet
        visible={workspacePickerOpen}
        onClose={() => setWorkspacePickerOpen(false)}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspace?.id ?? null}
        onSelect={setActiveWorkspaceId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  emptyWs: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 18, alignItems: "center", gap: 8, marginTop: 6 },
  emptyWsTitle: { fontSize: 15, fontWeight: "600", marginTop: 4 },
  emptyWsBody: { fontSize: 12.5, lineHeight: 18, textAlign: "center" },
  emptyWsBtn: { marginTop: 8, backgroundColor: "#ffffff", borderRadius: 12, paddingHorizontal: 16, height: 38, alignItems: "center", justifyContent: "center" },
  emptyWsBtnText: { color: "#0b0f19", fontSize: 13.5, fontWeight: "600" },
  scrollFlex: { flex: 1 },
  scroll: { paddingLeft: moderateScale(8), paddingRight: moderateScale(16), paddingBottom: moderateScale(24), gap: moderateScale(4) },
  section: { marginTop: moderateScale(10) },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: moderateScale(10),
    marginHorizontal: moderateScale(4),
  },
});
