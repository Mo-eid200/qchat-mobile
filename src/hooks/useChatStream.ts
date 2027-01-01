import { mediaUrls } from "../lib/media";
import { useCallback, useRef, useState } from "react";
import { queryClient } from "../lib/queryClient";
import { getStoredToken } from "../lib/api/authStorage";
import { createChatSession } from "../lib/api/chatSessions";
import { streamChatCompletion, type ChatStreamHandle, type StreamMessage } from "../lib/api/chatStream";
import { uploadFile } from "../lib/api/upload";
import type { ApiError } from "../lib/api/client";
import type { ChatFile, ChatMessage } from "../types/chat";
import type { AIStage } from "../components/chat/AIStatusIndicator";
import { useSound } from "../context/SoundContext";
import { playErrorSound, playMessageReceivedSound, playMessageSentSound } from "../lib/sounds";
import { takeMemoryNote } from "../lib/api/usage";

export type OutgoingAttachment = { id: string; uri: string; name: string; mimeType: string; size?: number };

type DocFormat = "pdf" | "docx" | "xlsx" | "pptx";

const DOC_LINK = /\[([^\]]*)\]\((https?:\/\/[^\s)]+\.(pdf|docx|xlsx|pptx))\)/i;

/** a message as the API takes it, with its photos and files in `payload` */
function toStreamMessage(m: ChatMessage): StreamMessage | null {
  const hasMedia = !!(m.images?.length || m.files?.length);
  if (!m.text.trim() && !hasMedia) return null;
  if (m.kind === "limit" || m.kind === "error") return null;
  return {
    role: m.role,
    content: m.text,
    ...(hasMedia
      ? {
          payload: {
            images: m.images ?? [],
            videos: m.videos ?? [],
            documents: (m.files ?? []).map((f) => ({ url: f.url, name: f.name, mimeType: f.mimeType, size: f.size })),
          },
        }
      : {}),
  };
}

// Same flow as the website's chat: upload what was attached, stream the
// reply with live status lines, attach the media Quark makes, and show a
// limit (free messages / Q-Power) as an upgrade card in the conversation.
export function useChatStream({
  setMessages,
  setPendingStage,
  setPendingDetail,
  agentId,
  workspaceId,
  onDocumentDetected,
  getMessages,
  onMemoryUpdated,
  onSessionCreated,
}: {
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  setPendingStage: React.Dispatch<React.SetStateAction<AIStage | null>>;
  /** a new chat was just made (first message, typed or spoken) */
  onSessionCreated?: (id: string) => void;
  setPendingDetail?: (detail: string | undefined) => void;
  agentId?: string | null;
  workspaceId?: string | null;
  onDocumentDetected?: (doc: { url: string; title: string; format: DocFormat }) => void;
  /** the conversation as it is now (a queued message is sent with it) */
  getMessages?: () => ChatMessage[];
  /** the last reply changed what Quark remembers */
  onMemoryUpdated?: () => void;
}) {
  const { soundsEnabled } = useSound();
  const [sending, setSending] = useState(false);
  const documentDetectedRef = useRef(false);
  // kept for the voice flow, which still shows its own line
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const streamRef = useRef<ChatStreamHandle | null>(null);
  const uploadAbortRef = useRef<(() => void)[]>([]);
  const pendingFolderIdRef = useRef<string | null>(null);
  // messages sent while a reply was on its way: each goes right after it,
  // answered with the full conversation (like Claude)
  type Queued = { text: string; modelId: string; effort?: string; attachments: OutgoingAttachment[]; linked?: string[] };
  const queueRef = useRef<Queued[]>([]);
  const [queued, setQueued] = useState<Queued[]>([]);
  const sendingRef = useRef(false);
  const sendRef = useRef<((...args: any[]) => any) | null>(null);
  // earlier chats to link with the next message
  const pendingLinksRef = useRef<string[]>([]);

  const ensureSession = useCallback(
    async (token: string): Promise<string | null> => {
      if (sessionIdRef.current) return sessionIdRef.current;
      const folderId = pendingFolderIdRef.current;
      pendingFolderIdRef.current = null;
      const created = await createChatSession(token, { agentId, workspaceId, folderId });
      if (created?.id) {
        sessionIdRef.current = created.id;
        onSessionCreated?.(created.id);
        // the new chat shows up in the side list right away
        queryClient.invalidateQueries({ queryKey: ["sessions"] });
        return created.id;
      }
      return null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [agentId, workspaceId]
  );

  function endTurn() {
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
    sendingRef.current = false;
    streamRef.current = null;
    uploadAbortRef.current = [];
    // the ring and notices follow what was just used — now, and again once
    // the server has finished billing the turn (it settles after the stream)
    queryClient.invalidateQueries({ queryKey: ["usage"] });
    setTimeout(() => queryClient.invalidateQueries({ queryKey: ["usage"] }), 2500);
    setTimeout(() => queryClient.invalidateQueries({ queryKey: ["usage"] }), 7000);
    // next waiting message, with the conversation as it now stands
    const next = queueRef.current.shift();
    setQueued([...queueRef.current]);
    if (next) {
      setTimeout(() => {
        sendRef.current?.(next.text, next.modelId, getMessages?.() ?? [], next.effort, next.attachments, next.linked);
      }, 120);
    }
  }

  /** a few seconds after a reply, see whether it changed Quark's memory */
  function checkMemory(sid: string) {
    if (!onMemoryUpdated) return;
    let tries = 0;
    const look = async () => {
      tries += 1;
      const note = await takeMemoryNote(sid);
      if (note.updated) onMemoryUpdated();
      else if (tries < 3) setTimeout(look, 4000);
    };
    setTimeout(look, 3500);
  }

  /** a limit becomes an upgrade card; anything else a short readable error */
  function appendProblem(err: ApiError | { message: string; isLimit?: boolean }) {
    const limit = !!(err as ApiError).isLimit;
    setMessages((prev) => [
      ...prev,
      {
        id: `${limit ? "limit" : "err"}-${Date.now()}`,
        role: "assistant",
        text: err.message,
        createdAt: Date.now(),
        kind: limit ? "limit" : "error",
      },
    ]);
  }

  const sendMessage = useCallback(
    async (
      text: string,
      modelId: string,
      history: ChatMessage[],
      _effort?: string,
      attachments: OutgoingAttachment[] = [],
      linked?: string[]
    ) => {
      const trimmed = text.trim();
      if (!trimmed && attachments.length === 0) return;
      if (sendingRef.current) {
        // a reply is on its way: this one waits and goes right after it
        queueRef.current.push({ text: trimmed, modelId, effort: _effort, attachments, linked: pendingLinksRef.current.splice(0) });
        setQueued([...queueRef.current]);
        return;
      }
      const linkedIds = linked && linked.length ? linked : pendingLinksRef.current.splice(0);

      sendingRef.current = true;
      setSending(true);
      documentDetectedRef.current = false;
      setQuotaMessage(null);

      const isImage = (a: OutgoingAttachment) => a.mimeType.startsWith("image/");
      const userId = `u-${Date.now()}`;
      // shown at once with the local photos; swapped for the stored URLs after upload
      const userMsg: ChatMessage = {
        id: userId,
        role: "user",
        text: trimmed,
        createdAt: Date.now(),
        images: attachments.filter(isImage).map((a) => a.uri),
        files: attachments.filter((a) => !isImage(a)).map((a) => ({ url: a.uri, name: a.name, mimeType: a.mimeType, size: a.size })),
      };
      setMessages((prev) => [...prev, userMsg]);
      setPendingStage(attachments.length ? "analyzing" : "thinking");
      playMessageSentSound(soundsEnabled, text);

      const token = await getStoredToken();
      if (!token) {
        endTurn();
        appendProblem({ message: "Please sign in again." });
        return;
      }

      // 1. upload what was attached
      let uploadedImages: string[] = [];
      let uploadedFiles: ChatFile[] = [];
      if (attachments.length) {
        try {
          const jobs = attachments.map((a) => uploadFile({ uri: a.uri, name: a.name, mimeType: a.mimeType }, { workspaceId }));
          uploadAbortRef.current = jobs.map((j) => j.abort);
          const results = await Promise.all(jobs.map((j) => j.promise));
          results.forEach((r, i) => {
            const a = attachments[i];
            if (r.kind === "image" || isImage(a)) uploadedImages.push(r.url);
            else uploadedFiles.push({ url: r.url, name: r.filename || a.name, mimeType: r.content_type || a.mimeType, size: r.bytes ?? a.size });
          });
        } catch (e: any) {
          endTurn();
          appendProblem(e?.message ? e : { message: "The attachment couldn't be uploaded. Please try again." });
          playErrorSound(soundsEnabled);
          return;
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === userId ? { ...m, images: uploadedImages, files: uploadedFiles } : m))
        );
      }
      const sentUser: ChatMessage = { ...userMsg, images: uploadedImages, files: uploadedFiles };

      // 2. the conversation
      const sid = await ensureSession(token);
      if (!sid) {
        endTurn();
        appendProblem({ message: "Couldn't start the conversation. Check your connection and try again." });
        return;
      }

      const streamMessages = [...history, sentUser]
        .map(toStreamMessage)
        .filter((m): m is StreamMessage => !!m);

      // 3. the reply, revealed smoothly
      const replyId = `a-${Date.now()}`;
      let started = false;
      let steps: import("../types/chat").ChatStep[] = [];
      const patchReply = (patch: Partial<ChatMessage>) => {
        ensureReply();
        setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, ...patch } : m)));
      };
      let fullText = "";
      let displayedLength = 0;
      let revealTimer: ReturnType<typeof setInterval> | null = null;

      function ensureReply() {
        if (started) return;
        started = true;
        setMessages((prev) => [
          ...prev,
          { id: replyId, role: "assistant", text: "", createdAt: Date.now(), streaming: true },
        ]);
      }

      function detectDocument(visibleText: string) {
        if (!onDocumentDetected || documentDetectedRef.current) return;
        const m = visibleText.match(DOC_LINK);
        if (m) {
          documentDetectedRef.current = true;
          onDocumentDetected({ url: m[2], title: m[1] || "Document", format: m[3].toLowerCase() as DocFormat });
        }
      }

      function startRevealLoop() {
        if (revealTimer) return;
        revealTimer = setInterval(() => {
          if (displayedLength >= fullText.length) {
            if (revealTimer) clearInterval(revealTimer);
            revealTimer = null;
            return;
          }
          // faster when far behind, so long replies never lag
          const behind = fullText.length - displayedLength;
          displayedLength = Math.min(displayedLength + Math.max(2, Math.ceil(behind / 40)), fullText.length);
          const visibleText = fullText.slice(0, displayedLength);
          setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, text: visibleText } : m)));
          detectDocument(visibleText);
        }, 16);
      }

      function finishReply(streamingDone = true) {
        if (revealTimer) clearInterval(revealTimer);
        revealTimer = null;
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: fullText, streaming: !streamingDone ? m.streaming : false } : m))
        );
        detectDocument(fullText);
      }

      streamRef.current = streamChatCompletion({
        token,
        sessionId: sid,
        model: modelId,
        messages: streamMessages,
        workspaceId,
        agentId,
        linkedSessionIds: linkedIds,
        onSessionGone: async () => {
          sessionIdRef.current = null;
          return ensureSession(token);
        },
        onStatus: ({ stage, detail, step }) => {
          if (step) {
            // the live step log (search, code, image…) shown on the reply
            const i = steps.findIndex((x) => x.id === step.id);
            steps = i >= 0 ? steps.map((x, j) => (j === i ? { ...x, ...step } : x)) : [...steps, step];
            patchReply({ steps });
            if (!detail) return;
          }
          if (!started || !fullText) {
            const s = (stage || "").toLowerCase();
            setPendingStage(
              s.includes("search") ? "searching"
              : s.includes("generat") || s.includes("image") || s.includes("video") ? "generating"
              : s.includes("analy") || s.includes("read") ? "analyzing"
              : "thinking"
            );
          }
          if (detail) setPendingDetail?.(detail);
        },
        onPayload: (payload) => {
          if (Array.isArray(payload.steps)) {
            steps = payload.steps;
            patchReply({ steps });
          }
          if (Array.isArray(payload.clarify?.questions) && payload.clarify.questions.length) {
            // questions before the work: answered by the next message
            setPendingStage(null);
            setPendingDetail?.(undefined);
            patchReply({ clarify: payload.clarify });
          }
          const forge = Array.isArray(payload.forge) ? payload.forge : [];
          const iris = Array.isArray(payload.iris) ? payload.iris : [];
          if (forge.length || iris.length) {
            setMessages((prev) =>
              prev.some((m) => m.id === replyId)
                ? prev.map((m) => (m.id === replyId ? { ...m, forge: [...(m.forge ?? []), ...forge], iris: [...(m.iris ?? []), ...iris] } : m))
                : [...prev, { id: replyId, role: "assistant", text: "", createdAt: Date.now(), streaming: true, forge, iris }]
            );
            started = true;
          }
          const images = mediaUrls(payload.images);
          const videos = mediaUrls(payload.videos);
          const docList = Array.isArray(payload.documents) ? payload.documents : Array.isArray(payload.files) ? payload.files : null;
          const docs: ChatFile[] = docList
            ? docList
                .map((d: any) => (typeof d === "string" ? { url: d } : d?.url ? { url: d.url, name: d.name || d.title, mimeType: d.mimeType || d.content_type } : null))
                .filter((d: ChatFile | null): d is ChatFile => !!d)
            : [];
          const actions = Array.isArray(payload.connector) ? payload.connector.filter((a: any) => a?.id) : [];
          if (!images.length && !videos.length && !docs.length && !actions.length) return;
          ensureReply();
          setMessages((prev) =>
            prev.map((m) =>
              m.id === replyId
                ? {
                    ...m,
                    images: [...(m.images ?? []), ...images.filter((u) => !(m.images ?? []).includes(u))],
                    videos: [...(m.videos ?? []), ...videos.filter((u) => !(m.videos ?? []).includes(u))],
                    files: [...(m.files ?? []), ...docs],
                    actions: [...(m.actions ?? []), ...actions],
                  }
                : m
            )
          );
        },
        onDelta: (delta) => {
          if (!started || fullText.length === 0) {
            setPendingStage("writing");
            setPendingDetail?.(undefined);
          }
          ensureReply();
          fullText += delta;
          startRevealLoop();
        },
        onDone: () => {
          if (!started && !steps.length) {
            appendProblem({ message: "No reply came back. Please try again." });
            playErrorSound(soundsEnabled);
          } else {
            finishReply();
            playMessageReceivedSound(soundsEnabled);
          }
          endTurn();
          if (started) checkMemory(sid);
          // the chat gets its title from the first exchange
          setTimeout(() => queryClient.invalidateQueries({ queryKey: ["sessions"] }), 1500);
        },
        onError: (err) => {
          if (started && fullText) finishReply();
          else if (started) {
            setMessages((prev) => prev.filter((m) => m.id !== replyId || (m.images?.length || m.videos?.length || m.files?.length)));
          }
          if (!started || !fullText) appendProblem(err);
          endTurn();
          playErrorSound(soundsEnabled);
        },
      });
    },
    [ensureSession, setMessages, setPendingStage, setPendingDetail, agentId, workspaceId, soundsEnabled, onDocumentDetected]
  );
  sendRef.current = sendMessage;

  /** chats to remember, sent with the next message (the server then keeps them) */
  const setPendingLinks = useCallback((ids: string[]) => {
    pendingLinksRef.current = ids.slice(0, 3);
  }, []);

  /** drop a message that was waiting to be sent */
  const unqueue = useCallback((index: number) => {
    queueRef.current.splice(index, 1);
    setQueued([...queueRef.current]);
  }, []);

  const abortAll = useCallback(() => {
    streamRef.current?.abort();
    streamRef.current = null;
    uploadAbortRef.current.forEach((a) => a());
    uploadAbortRef.current = [];
  }, []);

  const stopRequest = useCallback(() => {
    abortAll();
    queueRef.current = [];
    setQueued([]);
    sendingRef.current = false;
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
    setMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  }, [abortAll, setPendingStage, setPendingDetail, setMessages]);

  // New chat: the next message starts a new conversation
  const resetSession = useCallback(() => {
    abortAll();
    queueRef.current = [];
    setQueued([]);
    sendingRef.current = false;
    pendingLinksRef.current = [];
    sessionIdRef.current = null;
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
  }, [abortAll, setPendingStage, setPendingDetail]);

  // An older conversation picked from the list: new messages continue it
  const resumeSession = useCallback(
    (sessionId: string) => {
      abortAll();
      queueRef.current = [];
      setQueued([]);
      sendingRef.current = false;
      pendingLinksRef.current = [];
      sessionIdRef.current = sessionId;
      setPendingStage(null);
      setPendingDetail?.(undefined);
      setSending(false);
    },
    [abortAll, setPendingStage, setPendingDetail]
  );

  // Like New chat, but the new conversation starts inside this project
  const startInFolder = useCallback(
    (folderId: string) => {
      abortAll();
      queueRef.current = [];
      setQueued([]);
      sendingRef.current = false;
      sessionIdRef.current = null;
      pendingFolderIdRef.current = folderId;
      setPendingStage(null);
      setPendingDetail?.(undefined);
      setSending(false);
    },
    [abortAll, setPendingStage, setPendingDetail]
  );

  const currentSessionId = useCallback(() => sessionIdRef.current, []);

  return { sendMessage, stopRequest, resetSession, resumeSession, startInFolder, sending, ensureSession, quotaMessage, setQuotaMessage, currentSessionId, queued, unqueue, setPendingLinks };
}
