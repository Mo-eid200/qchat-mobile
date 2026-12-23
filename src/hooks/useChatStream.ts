import { useCallback, useRef, useState } from "react";
import { getStoredToken } from "../lib/api/authStorage";
import { createChatSession } from "../lib/api/chatSessions";
import { streamChatCompletion, type ChatStreamHandle, type StreamMessage } from "../lib/api/chatStream";
import type { ChatMessage } from "../types/chat";
import type { AIStage } from "../components/chat/AIStatusIndicator";
import { useSound } from "../context/SoundContext";
import { playErrorSound, playMessageReceivedSound, playMessageSentSound } from "../lib/sounds";

// 🔧 نفس فكرة useChatStream بتاعة الموقع بالظبط (نفس واجهة الاستخدام:
// sendMessage/stopRequest) -- بس بطبقة نقل مبنية على XMLHttpRequest
// بدل fetch+getReader() (أضمن توافقًا مع React Native)، ومربوطة بنظام
// حالة "بيفكر/بيكتب" (AIStage) اللي بنيناه بدل مؤشر كتابة عادي.
export function useChatStream({
  setMessages,
  setPendingStage,
  agentId,
  workspaceId,
  onDocumentDetected,
}: {
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  setPendingStage: React.Dispatch<React.SetStateAction<AIStage | null>>;
  agentId?: string | null;
  workspaceId?: string | null;
  onDocumentDetected?: (doc: { url: string; title: string; format: "pdf" | "docx" | "xlsx" | "pptx" }) => void;
}) {
  const { soundsEnabled } = useSound();
  const [sending, setSending] = useState(false);
  // ✅ Reset per message-turn (see sendMessage below) so a NEW
  // document link in a later reply can still be detected — without
  // this, only the very first document link in the whole session
  // would ever open the panel.
  const documentDetectedRef = useRef(false);
  // ✅ WALLET_EXHAUSTED/FREE_LIMIT_REACHED shown as a single banner
  // below the composer (same pattern as useVoiceChat's error), never
  // as a chat bubble — appendError() below routes these two codes
  // here instead of into the message list.
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const streamRef = useRef<ChatStreamHandle | null>(null);
  // 🔧 لو محدد، أول session جديدة هتتولد جوّه المشروع ده تحديدًا --
  // بيتصفّر بمجرد الاستخدام مرة واحدة.
  const pendingFolderIdRef = useRef<string | null>(null);

  const ensureSession = useCallback(async (token: string): Promise<string | null> => {
    if (sessionIdRef.current) return sessionIdRef.current;
    const folderId = pendingFolderIdRef.current;
    pendingFolderIdRef.current = null;
    const created = await createChatSession(token, { agentId, workspaceId, folderId });
    if (created?.id) {
      sessionIdRef.current = created.id;
      return created.id;
    }
    return null;
  }, [agentId, workspaceId]);

  // ✅ FIX: WALLET_EXHAUSTED/FREE_LIMIT_REACHED now go ONLY to the
  // quotaMessage banner below the composer, not into the chat as a
  // bubble too — was showing both (a bubble with the raw JSON body,
  // AND a separate clean banner), which is redundant. Every other
  // error still becomes a chat bubble as before.
  function appendError(message: string) {
    try {
      const parsed = JSON.parse(message);
      const errObj = parsed?.error ?? parsed;
      if (errObj?.code === "WALLET_EXHAUSTED" || errObj?.code === "FREE_LIMIT_REACHED") {
        setQuotaMessage(
          "You've reached today's free limit or your Q-Power balance is exhausted. Please upgrade your plan."
        );
        return;
      }
    } catch {
      // not JSON — falls through to the normal bubble path below
    }
    setMessages((prev) => [
      ...prev,
      { id: `err-${Date.now()}`, role: "assistant", text: `⚠️ ${message}`, createdAt: Date.now() },
    ]);
  }

  const sendMessage = useCallback(
    async (text: string, modelId: string, history: ChatMessage[], effort?: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) return;

      setSending(true);
      documentDetectedRef.current = false;

      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", text: trimmed, createdAt: Date.now() };
      setMessages((prev) => [...prev, userMsg]);
      setPendingStage("thinking");
      playMessageSentSound(soundsEnabled);

      const token = await getStoredToken();
      if (!token) {
        setPendingStage(null);
        setSending(false);
        appendError("You need to sign in again.");
        return;
      }

      const sid = await ensureSession(token);
      if (!sid) {
        setPendingStage(null);
        setSending(false);
        appendError("Couldn't start a session. Please try again.");
        return;
      }

      const streamMessages: StreamMessage[] = [...history, userMsg]
        .filter((m) => m.text.trim().length > 0)
        .map((m) => ({ role: m.role, content: m.text }));

      const replyId = `a-${Date.now()}`;
      let started = false;
      let fullText = "";
      // 🔧 تنعيم الظهور -- القطع اللي بتوصل من السيرفر ممكن تكون
      // كبيرة (جملة كاملة مرة واحدة مثلًا)، فبدل ما نعرضها فورًا،
      // بنخزّنها في طابور ونوريها تدريجيًا بسرعة ثابتة (حرفين كل
      // 12ms تقريبًا)، مستقل تمامًا عن حجم/توقيت وصول القطع الفعلية.
      let displayedLength = 0;
      let revealTimer: ReturnType<typeof setInterval> | null = null;

      function startRevealLoop() {
        if (revealTimer) return;
        revealTimer = setInterval(() => {
          if (displayedLength >= fullText.length) {
            if (revealTimer) clearInterval(revealTimer);
            revealTimer = null;
            return;
          }
          displayedLength = Math.min(displayedLength + 2, fullText.length);
          const visibleText = fullText.slice(0, displayedLength);
          setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, text: visibleText } : m)));

          // ✅ Same detection the web's QXTChatClient.tsx uses —
          // fires the moment a generated document link (R2 URL to a
          // .pdf/.docx/.xlsx/.pptx) appears in the revealed-so-far
          // text, opening the preview panel automatically.
          if (onDocumentDetected && !documentDetectedRef.current) {
            const docMatch = visibleText.match(
              /\[([^\]]*)\]\((https?:\/\/[^\s)]+\.(pdf|docx|xlsx|pptx))\)/i
            );
            if (docMatch) {
              documentDetectedRef.current = true;
              const [, linkText, docUrl, docExt] = docMatch;
              onDocumentDetected({
                url: docUrl,
                title: linkText || "Document",
                format: docExt.toLowerCase() as "pdf" | "docx" | "xlsx" | "pptx",
              });
            }
          }
        }, 12);
      }

      streamRef.current = streamChatCompletion({
        token,
        sessionId: sid,
        model: modelId,
        messages: streamMessages,
        spaceType: workspaceId ? "workspace" : "personal",
        workspaceId,
        agentId,
        effort,
        onDelta: (delta) => {
          if (!started) {
            started = true;
            setPendingStage("writing");
            setMessages((prev) => [
              ...prev,
              { id: replyId, role: "assistant", text: "", createdAt: Date.now(), streaming: true },
            ]);
          }
          fullText += delta;
          startRevealLoop();
        },
        onDone: () => {
          if (revealTimer) clearInterval(revealTimer);
          // 🔧 لو الطلب نجح بس مفيش أي محتوى وصل خالص (حالة نادرة) --
          // نوري رسالة واضحة بدل ما مؤشر "بيفكر" يختفي فجأة من غير
          // أي رد ظاهر.
          if (!started) {
            appendError("No response was returned. Please try again.");
            playErrorSound(soundsEnabled);
          } else {
            // 🔧 لو لسه فيه نص متبقي معروضش (السيرفر خلص أسرع من
            // التنعيم)، نوريه كامل فورًا بدل ما نستنى.
            setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, text: fullText, streaming: false } : m)));
            playMessageReceivedSound(soundsEnabled);
          }
          setPendingStage(null);
          setSending(false);
          streamRef.current = null;
        },
        onError: (message) => {
          if (revealTimer) clearInterval(revealTimer);
          if (!started) {
            appendError(message);
          } else {
            setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, text: fullText, streaming: false } : m)));
          }
          setPendingStage(null);
          setSending(false);
          streamRef.current = null;
          playErrorSound(soundsEnabled);
        },
      });
    },
    [sending, ensureSession, setMessages, setPendingStage, agentId, workspaceId, soundsEnabled]
  );

  const stopRequest = useCallback(() => {
    streamRef.current?.abort();
    streamRef.current = null;
    setPendingStage(null);
    setSending(false);
  }, [setPendingStage]);

  // 🔧 New Chat -- بيقفل أي طلب شغال، ويصفّر الـ session الحالية
  // عشان أول رسالة جاية تعمل session جديدة فعليًا (مش تكمل في القديمة).
  const resetSession = useCallback(() => {
    streamRef.current?.abort();
    streamRef.current = null;
    sessionIdRef.current = null;
    setPendingStage(null);
    setSending(false);
  }, [setPendingStage]);

  // 🔧 لما المستخدم يدوس على محادثة قديمة من القائمة الجانبية -- أي
  // رسالة جديدة تبعتها تكمل في نفس الـ session ID دي بدل ما تعمل
  // session جديدة.
  const resumeSession = useCallback((sessionId: string) => {
    streamRef.current?.abort();
    streamRef.current = null;
    sessionIdRef.current = sessionId;
    setPendingStage(null);
    setSending(false);
  }, [setPendingStage]);

  // 🔧 نفس فكرة resetSession بالظبط، بس بيحدد إن أول رسالة جاية
  // تعمل session جديدة *مربوطة بالمشروع ده* من الأول.
  const startInFolder = useCallback((folderId: string) => {
    streamRef.current?.abort();
    streamRef.current = null;
    sessionIdRef.current = null;
    pendingFolderIdRef.current = folderId;
    setPendingStage(null);
    setSending(false);
  }, [setPendingStage]);

  return { sendMessage, stopRequest, resetSession, resumeSession, startInFolder, sending, ensureSession, quotaMessage, setQuotaMessage };
}
