import { useRouter, useLocalSearchParams } from "expo-router";
import BirthdayGate from "../components/BirthdayGate";
import { useEffect, useRef, useState } from "react";
import { AppState, Image, KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { verticalScale } from "react-native-size-matters";
import ChatComposer, { type ComposerHandle } from "../components/ChatFooterBar";
import type { VoiceTurn } from "../hooks/useVoiceChat";
import CodeArtifactPanel from "../components/chat/CodeArtifactPanel";
import DocumentPreviewPanel, { type DocumentFormat } from "../components/chat/DocumentPreviewPanel";
import ChatHeader from "../components/ChatHeader";
import MessageList from "../components/chat/MessageList";
import type { AIStage } from "../components/chat/AIStatusIndicator";
import type { ChatMessage } from "../types/chat";
import ConversationsPanel from "../components/ConversationsPanel";
import LiquidEdgeTab from "../components/LiquidEdgeTab";
import { QMark } from "../components/QMark";
import SettingsPanel from "../components/SettingsPanel";
import WelcomeScreen from "../components/WelcomeScreen";
import { useColors } from "../constants/colors";
import { useTheme } from "../context/ThemeContext";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { useWorkspace } from "../context/WorkspaceContext";
import { useCrossfadeTransition } from "../hooks/useCrossfadeTransition";
import { useChatStream, type OutgoingAttachment } from "../hooks/useChatStream";
import { useFoldersQuery, useSessionsQuery, useSidebarMutations } from "../hooks/useSidebarQueries";
import { usePushNotifications } from "../hooks/usePushNotifications";
import { useCurrentUserQuery } from "../hooks/useCurrentUserQuery";
import { getStoredToken, removeStoredToken } from "../lib/api/authStorage";
import { queryClient } from "../lib/queryClient";
import { getChatSessionMessages } from "../lib/api/chatSessions";
import { unregisterPushToken } from "../lib/api/pushToken";
import { shareChatsAsDocx } from "../lib/exportChatsDocx";
import AddToProjectSheet from "../components/conversations/AddToProjectSheet";
import ConfirmSheet from "../components/conversations/ConfirmSheet";
import InputPromptSheet from "../components/conversations/InputPromptSheet";
import { useTranslation } from "../i18n/useTranslation";
import UsageRing from "../components/UsageRing";
import UsageSheet from "../components/UsageSheet";
import LinkChatSheet from "../components/chat/LinkChatSheet";
import type { ComposerNotice } from "../components/chat/ComposerNotices";
import { useUsageQuery } from "../hooks/useUsageQuery";
import { ringOf } from "../lib/api/usage";
import { useBilling } from "../context/BillingContext";

const SETTINGS_SOURCE = require("../../assets/setting.png");
/** the drawn height of both side-tab marks: the Q and the settings sheet match */
const TAB_MARK = 26;

export default function ChatScreen() {
  const router = useRouter();
  const colors = useColors();
  const { scheme } = useTheme();
  const [openSide, setOpenSide] = useState<"left" | "right" | null>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  const composerRef = useRef<ComposerHandle>(null);
  const lastModelRef = useRef<string | null>(null);
  const [hasSession, setHasSession] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [artifact, setArtifact] = useState<{ code: string; language: string } | null>(null);
  // ✅ Named documentPreview (not "document") to avoid shadowing
  // any global — harmless in React Native (no DOM), but confusing.
  const [documentPreview, setDocumentPreview] = useState<{ url: string; title: string; format: DocumentFormat } | null>(null);
  const [pendingStage, setPendingStage] = useState<AIStage | null>(null);
  // the live status line while Quark works ("Searching the web for…")
  const [pendingDetail, setPendingDetail] = useState<string | undefined>(undefined);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const { activeAgentId } = useAgentRuntime();
  const { activeWorkspace } = useWorkspace();
  const { t } = useTranslation();
  const currentWorkspaceId = activeWorkspace?.id ?? null;

  const [renamePromptOpen, setRenamePromptOpen] = useState(false);
  const [addToProjectOpen, setAddToProjectOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // 🔧 نفس مصدر الحقيقة بالظبط اللي القائمة الجانبية بتستخدمه (نفس
  // مفتاح الكاش) -- عشان Star/Rename/Delete من الهيدر والقائمة
  // الجانبية يفضلوا متزامنين لحظيًا مع بعض، مش نسختين منفصلتين.
  const sessionsQuery = useSessionsQuery(activeAgentId, currentWorkspaceId);
  const foldersQuery = useFoldersQuery(activeAgentId, currentWorkspaceId);
  const mutations = useSidebarMutations(activeAgentId, currentWorkspaceId);

  // 🔧 المحادثة النشطة ممكن تكون في القايمة العادية أو جوه مشروع --
  // لازم ندوّر في المكانين، مش القايمة العادية بس (كان ده الباغ:
  // Star غلط لأي محادثة جوه مشروع).
  const currentSession =
    sessionsQuery.data?.find((s) => s.id === activeSessionId) ??
    foldersQuery.data?.flatMap((f) => f.chats ?? []).find((s) => s.id === activeSessionId);
  const isStarred = !!currentSession?.starred;

  // 🔧 اسم المستخدم الحقيقي بدل "محمد" الثابتة -- بيستخدم أول اسم
  // بس (لو الاسم الكامل موجود) عشان الترحيب يبقى شخصي وطبيعي.
  const { data: currentUser } = useCurrentUserQuery();
  const welcomeName = currentUser?.fullName?.split(" ")[0] || currentUser?.email?.split("@")[0] || "";

  // 🔧 بيشتغل مرة واحدة بعد تسجيل الدخول -- طلب الإذن + محاولة
  // تسجيل التوكن (لسه معلّق لحد ما الباك إند يجهّز الـ endpoint).
  usePushNotifications();

  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;
  const [memoryNoteAt, setMemoryNoteAt] = useState(0);

  const { sendMessage, stopRequest, sending, resetSession, resumeSession, startInFolder, ensureSession, quotaMessage, currentSessionId, queued, unqueue, setPendingLinks } = useChatStream({
    setMessages,
    setPendingStage,
    setPendingDetail,
    agentId: activeAgentId,
    workspaceId: currentWorkspaceId,
    onDocumentDetected: setDocumentPreview,
    getMessages: () => messagesRef.current,
    onMemoryUpdated: () => setMemoryNoteAt(Date.now()),
    // the header's rename / star / delete work on a brand-new chat too
    onSessionCreated: (id) => setActiveSessionId(id),
  });

  // ── usage ring, notices above the box, linked chats ────────────────────
  const usageQuery = useUsageQuery(currentWorkspaceId);
  const usage = usageQuery.data;
  const ring = ringOf(usage);
  const [usageOpen, setUsageOpen] = useState(false);
  const { openPlans, openAddOns, canBuyAddOns, canPurchase } = useBilling();
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});
  const [linkSheetOpen, setLinkSheetOpen] = useState(false);
  const [linkedChats, setLinkedChats] = useState<{ id: string; title: string }[]>([]);

  useEffect(() => {
    if (!memoryNoteAt) return;
    const timer = setTimeout(() => setMemoryNoteAt(0), 5000);
    return () => clearTimeout(timer);
  }, [memoryNoteAt]);

  const fill = (template: string, vars: Record<string, string | number>) =>
    Object.entries(vars).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), template);

  const chatId = activeSessionId ?? currentSessionId();
  const notices: ComposerNotice[] = [];
  if (memoryNoteAt) notices.push({ id: "memory", icon: "cpu", tone: "brand", text: t("notice_memory") });
  queued.forEach((q, i) =>
    notices.push({ id: `queued-${i}-${q.text.slice(0, 12)}`, icon: "clock", text: `${t("notice_queued")}: ${q.text || "…"}`, onDismiss: () => unqueue(i) })
  );
  if (usage?.plan === "free") {
    const left = Math.max(0, usage.free_limit - usage.free_used);
    if (left > 0 && left <= 1 && !dismissed.free)
      notices.push({
        id: "free",
        icon: "zap",
        tone: "warn",
        text: fill(t("notice_free_low"), { n: left }),
        action: canPurchase ? { label: t("limit_upgrade"), onPress: () => openPlans() } : undefined,
        onDismiss: () => setDismissed((d) => ({ ...d, free: true })),
      });
  } else if (usage?.plan === "paid") {
    if (usage.percent_left > 0 && usage.percent_left < 15 && !dismissed.wallet)
      notices.push({
        id: "wallet",
        icon: "battery",
        tone: "warn",
        text: t("notice_wallet_low"),
        action: canBuyAddOns
          ? { label: t("addons_title"), onPress: openAddOns }
          : canPurchase
            ? { label: t("limit_upgrade"), onPress: () => openPlans() }
            : undefined,
        onDismiss: () => setDismissed((d) => ({ ...d, wallet: true })),
      });
    if (usage.paid_limit > 0 && usage.paid_used >= usage.paid_limit * 0.9 && !dismissed.fair)
      notices.push({ id: "fair", icon: "shield", tone: "warn", text: t("notice_fair_use"), onDismiss: () => setDismissed((d) => ({ ...d, fair: true })) });
  }
  if (hasSession && chatId && messages.length >= 100 && !dismissed[`long-${chatId}`])
    notices.push({
      id: "long",
      icon: "layers",
      text: t("notice_long_chat"),
      action: {
        label: t("notice_long_chat_action"),
        onPress: () => {
          const title = currentSession?.title || "";
          handleNewChat();
          setPendingLinks([chatId]);
          setLinkedChats([{ id: chatId, title }]);
          setTimeout(() => composerRef.current?.focus(), 320);
        },
      },
      onDismiss: () => setDismissed((d) => ({ ...d, [`long-${chatId}`]: true })),
    });

  const linkableSessions = (sessionsQuery.data ?? []).filter((s) => s.id !== chatId);
  function changeLinked(ids: string[]) {
    const all = [...(sessionsQuery.data ?? []), ...(foldersQuery.data?.flatMap((f) => f.chats ?? []) ?? [])];
    setLinkedChats(ids.map((id) => ({ id, title: all.find((x) => x.id === id)?.title ?? "" })));
    setPendingLinks(ids);
  }

  // 🔧 رسايل الصوت بتوصل جاهزة (نص المستخدم + نص الرد) دفعة واحدة
  // من useVoiceChat -- بنضيفهم زي أي رسالتين عاديتين، مش عن طريق
  // الـ Streaming (الرد وصل كامل من الأساس، مفيش داعي نمثّل تدريجي).
  // a voice turn shows up as it happens: the words heard, then the reply word by word
  function handleVoiceMessages(turn: VoiceTurn) {
    if (!hasSession) setHasSession(true);
    const uid = `u-${turn.id}`;
    const aid = `a-${turn.id}`;
    if (turn.remove) {
      const next = messagesRef.current.filter((m) => m.id !== uid);
      setMessages(next);
      // nothing left: back to the welcome screen, as before the mic
      if (!next.length) setHasSession(false);
      return;
    }
    if (turn.problem) {
      const { message, limit } = turn.problem;
      setHasSession(true);
      setMessages((prev) => [
        ...prev,
        { id: `${limit ? "limit" : "err"}-${turn.id}`, role: "assistant", text: message, createdAt: Date.now(), kind: limit ? "limit" : "error" },
      ]);
      queryClient.invalidateQueries({ queryKey: ["usage"] });
      return;
    }
    setMessages((prev) => {
      let next = prev;
      const now = Date.now();
      if (turn.user !== undefined) {
        next = next.some((m) => m.id === uid)
          ? next.map((m) => (m.id === uid ? { ...m, text: turn.user! } : m))
          : [...next, { id: uid, role: "user", text: turn.user, createdAt: now }];
      }
      if (turn.reply !== undefined) {
        next = next.some((m) => m.id === aid)
          ? next.map((m) => (m.id === aid ? { ...m, text: turn.reply!, streaming: turn.streaming } : m))
          : [...next, { id: aid, role: "assistant", text: turn.reply, createdAt: now + 1, streaming: turn.streaming }];
      }
      return next;
    });
    if (!turn.streaming) {
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ["sessions"] }), 1500);
      queryClient.invalidateQueries({ queryKey: ["usage"] });
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ["usage"] }), 2500);
    }
  }

  function handleNewChat() {
    resetSession();
    setLinkedChats([]);
    setMessages([]);
    setPendingStage(null);
    setHasSession(false);
    setActiveSessionId(null);
    setOpenSide(null);
  }

  function handleNewChatInFolder(folderId: string) {
    startInFolder(folderId);
    setMessages([]);
    setPendingStage(null);
    setHasSession(false);
    setActiveSessionId(null);
    setOpenSide(null);
  }

  async function handleSelectSession(sessionId: string, force = false) {
    if (sessionId === activeSessionId && !force) {
      setOpenSide(null);
      return;
    }

    resumeSession(sessionId);
    setActiveSessionId(sessionId);
    setPendingStage(null);
    setMessages([]);
    setHasSession(true);
    setOpenSide(null);

    const token = await getStoredToken();
    if (!token) return;

    const loaded = await getChatSessionMessages(token, sessionId);
    setMessages(loaded);
  }

  function handleRenameCurrentSession(title: string) {
    setRenamePromptOpen(false);
    if (!activeSessionId) return;
    mutations.renameSession(activeSessionId, title);
  }

  function handleToggleStar() {
    if (!activeSessionId) return;
    mutations.toggleStar(activeSessionId, !isStarred);
  }

  function handleDeleteCurrentSession() {
    setDeleteConfirmOpen(false);
    if (!activeSessionId) return;
    mutations.deleteSession(activeSessionId);
    handleNewChat();
  }

  async function handleShareCurrentSession() {
    if (messages.length === 0) return;
    await shareChatsAsDocx("Chat", [
      { title: "Chat", messages: messages.map((m) => ({ role: m.role, text: m.text })) },
    ]);
  }

  const { fromStyle: welcomeAnimStyle, toStyle: sessionAnimStyle } = useCrossfadeTransition(hasSession);

  // no fade-in of our own here: the page transition already fades. A fade that
  // starts invisible could stay invisible when Android paused the app at that
  // moment (a permission prompt right after sign-in) — the black screen.

  // ✅ FIX: switching between Personal and a Workspace (or between
  // two different workspaces) via ConversationsPanel's
  // setActiveWorkspaceId never reset the chat screen — the old
  // conversation, its messages, and session id all stayed exactly
  // as they were, silently mixing content from one wallet/context
  // into another. Mirrors the web's useChatLifecycle.ts: any change
  // to currentWorkspaceId after the initial mount clears the active
  // session and messages, same as pressing "New chat" manually.
  const prevWorkspaceIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (prevWorkspaceIdRef.current === undefined) {
      // Initial mount — this establishes the starting context, not
      // a user-initiated switch.
      prevWorkspaceIdRef.current = currentWorkspaceId;
      return;
    }
    if (prevWorkspaceIdRef.current === currentWorkspaceId) return;
    prevWorkspaceIdRef.current = currentWorkspaceId;

    resetSession();
    setMessages([]);
    setPendingStage(null);
    setHasSession(false);
    setActiveSessionId(null);
  }, [currentWorkspaceId]);

  async function handleSignOut() {
    const token = await getStoredToken();
    if (token) await unregisterPushToken(token);
    await removeStoredToken();
    queryClient.clear();
    router.replace("/login");
  }

  function handleSend(text: string, modelId: string, effort: string, attachments: OutgoingAttachment[] = []) {
    if (!hasSession) setHasSession(true);
    lastModelRef.current = modelId;
    sendMessage(text, modelId, messages, effort, attachments);
    // the links go with this message; the server keeps them on the chat
    if (linkedChats.length) setLinkedChats([]);
  }

  // Regenerate a reply, or try again after an error: resend the question
  // that led to it, with the conversation as it was before that question.
  function handleResend(assistantId: string) {
    if (sending) return;
    const idx = messages.findIndex((m) => m.id === assistantId);
    let u = idx - 1;
    while (u >= 0 && messages[u].role !== "user") u--;
    if (u < 0) return;
    const question = messages[u];
    const model = lastModelRef.current ?? composerRef.current?.modelId();
    if (!model || (!question.text && !question.images?.length)) return;
    const before = messages.slice(0, u);
    setMessages(before);
    sendMessage(question.text, model, before, "medium", []);
  }

  // Edit: the message goes back into the box, ready to change and send again
  function handleEditMessage(id: string) {
    const m = messages.find((x) => x.id === id);
    if (m?.text) composerRef.current?.fill(m.text);
  }

  // A reply finished while the app was away (or its stream broke when the
  // app went to the background): reload the chat so the full saved reply shows.
  async function reloadSession(sessionId: string) {
    const token = await getStoredToken();
    if (!token) return;
    const loaded = await getChatSessionMessages(token, sessionId).catch(() => null);
    if (loaded && loaded.length) setMessages(loaded);
  }

  // Tapping "Quark replied" opens that chat
  const linkParams = useLocalSearchParams<{ session?: string }>();
  useEffect(() => {
    const id = typeof linkParams.session === "string" ? linkParams.session : "";
    if (!id) return;
    if (id === (currentSessionId() ?? activeSessionId)) reloadSession(id);
    else handleSelectSession(id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkParams.session]);

  // Left the app while Quark was replying: when back, show the finished reply
  const awayWhileSending = useRef(false);
  const sendingRef = useRef(sending);
  sendingRef.current = sending;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        if (sendingRef.current) awayWhileSending.current = true;
        return;
      }
      if (!awayWhileSending.current) return;
      awayWhileSending.current = false;
      setTimeout(() => {
        const id = currentSessionId();
        if (id && !sendingRef.current) reloadSession(id);
      }, 1200);
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // New chat from the pen button: start fresh and put the cursor in the box
  function handleNewChatAndFocus() {
    handleNewChat();
    setTimeout(() => composerRef.current?.focus(), 320);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.surface }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      <Animated.View style={styles.entryWrap}>
        <ChatHeader
          hasSession={hasSession}
          isStarred={isStarred}
          onNewChat={handleNewChatAndFocus}
          onShare={handleShareCurrentSession}
          onRename={() => setRenamePromptOpen(true)}
          onToggleStar={handleToggleStar}
          onAddToProject={() => setAddToProjectOpen(true)}
          onDelete={() => setDeleteConfirmOpen(true)}
          onHeightChange={setHeaderHeight}
          usageSlot={
            ring ? (
              <UsageRing
                left={ring.left}
                state={ring.state}
                segments={ring.segments}
                value={ring.label}
                onPress={() => setUsageOpen(true)}
                label={t("usage_title")}
              />
            ) : null
          }
        />

        <View style={styles.content}>
          <Animated.View
            style={[styles.absoluteFillArea, welcomeAnimStyle]}
            pointerEvents={hasSession ? "none" : "auto"}
          >
            <WelcomeScreen userName={welcomeName} />
          </Animated.View>

          <Animated.View
            style={[styles.sessionArea, sessionAnimStyle]}
            pointerEvents={hasSession ? "auto" : "none"}
          >
            <MessageList
              messages={messages}
              bottomPadding={verticalScale(12)}
              onEditMessage={handleEditMessage}
              onResend={handleResend}
              busy={sending}
              pendingStage={pendingStage}
              pendingDetail={pendingDetail}
              onOpenArtifact={(code, language) => setArtifact({ code, language })}
              sessionId={activeSessionId ?? currentSessionId()}
              onAnswer={(answer) => {
                const model = lastModelRef.current ?? composerRef.current?.modelId();
                if (model) handleSend(answer, model, "medium", []);
              }}
            />
          </Animated.View>
        </View>

        <ChatComposer
          onSend={handleSend}
          onHeightChange={setFooterHeight}
          ensureSession={ensureSession}
          onVoiceMessages={handleVoiceMessages}
          quotaMessage={quotaMessage}
          sending={sending}
          onStop={stopRequest}
          controlRef={composerRef}
          notices={notices}
          onLinkChat={() => setLinkSheetOpen(true)}
          linkedChats={linkedChats}
          onUnlinkChat={(id) => changeLinked(linkedChats.filter((c) => c.id !== id).map((c) => c.id))}
        />

        <UsageSheet visible={usageOpen} onClose={() => setUsageOpen(false)} usage={usage} />
        <LinkChatSheet
          visible={linkSheetOpen}
          onClose={() => setLinkSheetOpen(false)}
          sessions={linkableSessions}
          selected={linkedChats.map((c) => c.id)}
          onChange={changeLinked}
        />

        <LiquidEdgeTab
          side="left"
          iconSize={32}
          waveScale={2.0}
          curveHeight={80}
          bottomInset={footerHeight}
          topInset={headerHeight}
          screenHeight={containerHeight}
          compact={hasSession && messages.length > 0}
          disabled={openSide === "right"}
          onOpenChange={(open) => setOpenSide(open ? "left" : null)}
          icon={<QMark size={TAB_MARK} onLight={scheme === "light"} />}
          panelContent={
            <ConversationsPanel
              bottomInset={footerHeight}
              activeSessionId={activeSessionId}
              onSelectSession={handleSelectSession}
              onNewChat={handleNewChatAndFocus}
              onNewChatInFolder={handleNewChatInFolder}
            />
          }
        />

        <LiquidEdgeTab
          side="right"
          iconSize={32}
          waveScale={2.0}
          curveHeight={80}
          bottomInset={footerHeight}
          topInset={headerHeight}
          screenHeight={containerHeight}
          compact={hasSession && messages.length > 0}
          disabled={openSide === "left"}
          onOpenChange={(open) => setOpenSide(open ? "right" : null)}
          icon={<Image source={SETTINGS_SOURCE} style={styles.logoIconRight} resizeMode="contain" />}
          panelContent={<SettingsPanel bottomInset={footerHeight} onSignOut={handleSignOut} />}
        />

        <InputPromptSheet
          visible={renamePromptOpen}
          onClose={() => setRenamePromptOpen(false)}
          title={t("sidebar_rename_chat_title")}
          placeholder={t("sidebar_chat_name_placeholder")}
          confirmLabel={t("prompt_save")}
          onConfirm={handleRenameCurrentSession}
        />

        <AddToProjectSheet
          visible={addToProjectOpen}
          onClose={() => setAddToProjectOpen(false)}
          sessionId={activeSessionId}
          agentId={activeAgentId}
          workspaceId={currentWorkspaceId}
        />

        <ConfirmSheet
          visible={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          title={t("session_menu_delete")}
          message={t("sidebar_delete_chat_message")}
          onConfirm={handleDeleteCurrentSession}
        />

        <CodeArtifactPanel
          visible={!!artifact}
          code={artifact?.code ?? null}
          language={artifact?.language ?? null}
          onClose={() => setArtifact(null)}
        />

        <DocumentPreviewPanel
          visible={!!documentPreview}
          url={documentPreview?.url ?? null}
          title={documentPreview?.title ?? null}
          format={documentPreview?.format ?? null}
          onClose={() => setDocumentPreview(null)}
        />
      </Animated.View>
      <BirthdayGate onSignOut={handleSignOut} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  entryWrap: { flex: 1 },
  content: {
    flex: 1,
  },
  absoluteFillArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sessionArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  // setting.png has clear space round the drawing (302x432 of 512x512); this size and
  // nudge make the drawing itself TAB_MARK high and centred, like the Q
  logoIconRight: { width: TAB_MARK * 1.1852, height: TAB_MARK * 1.1852, transform: [{ translateX: 0.00 }, { translateY: -0.48 }] },
});
