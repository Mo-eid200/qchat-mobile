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
}: {
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  setPendingStage: React.Dispatch<React.SetStateAction<AIStage | null>>;
  setPendingDetail?: (detail: string | undefined) => void;
  agentId?: string | null;
  workspaceId?: string | null;
  onDocumentDetected?: (doc: { url: string; title: string; format: DocFormat }) => void;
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

  const ensureSession = useCallback(
    async (token: string): Promise<string | null> => {
      if (sessionIdRef.current) return sessionIdRef.current;
      const folderId = pendingFolderIdRef.current;
      pendingFolderIdRef.current = null;
      const created = await createChatSession(token, { agentId, workspaceId, folderId });
      if (created?.id) {
        sessionIdRef.current = created.id;
        // the new chat shows up in the side list right away
        queryClient.invalidateQueries({ queryKey: ["sessions"] });
        return created.id;
      }
      return null;
    },
    [agentId, workspaceId]
  );

  function endTurn() {
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
    streamRef.current = null;
    uploadAbortRef.current = [];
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
      attachments: OutgoingAttachment[] = []
    ) => {
      const trimmed = text.trim();
      if ((!trimmed && attachments.length === 0) || sending) return;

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
      playMessageSentSound(soundsEnabled);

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
        onSessionGone: async () => {
          sessionIdRef.current = null;
          return ensureSession(token);
        },
        onStatus: ({ stage, detail }) => {
          if (!started) {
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
          const images: string[] = Array.isArray(payload.images) ? payload.images.filter((x: any) => typeof x === "string") : [];
          const videos: string[] = Array.isArray(payload.videos) ? payload.videos.filter((x: any) => typeof x === "string") : [];
          const docs: ChatFile[] = Array.isArray(payload.documents)
            ? payload.documents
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
                    images: [...(m.images ?? []), ...images],
                    videos: [...(m.videos ?? []), ...videos],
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
          if (!started) {
            appendProblem({ message: "No reply came back. Please try again." });
            playErrorSound(soundsEnabled);
          } else {
            finishReply();
            playMessageReceivedSound(soundsEnabled);
          }
          endTurn();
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
    [sending, ensureSession, setMessages, setPendingStage, setPendingDetail, agentId, workspaceId, soundsEnabled, onDocumentDetected]
  );

  const abortAll = useCallback(() => {
    streamRef.current?.abort();
    streamRef.current = null;
    uploadAbortRef.current.forEach((a) => a());
    uploadAbortRef.current = [];
  }, []);

  const stopRequest = useCallback(() => {
    abortAll();
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
    setMessages((prev) => prev.map((m) => (m.streaming ? { ...m, streaming: false } : m)));
  }, [abortAll, setPendingStage, setPendingDetail, setMessages]);

  // New chat: the next message starts a new conversation
  const resetSession = useCallback(() => {
    abortAll();
    sessionIdRef.current = null;
    setPendingStage(null);
    setPendingDetail?.(undefined);
    setSending(false);
  }, [abortAll, setPendingStage, setPendingDetail]);

  // An older conversation picked from the list: new messages continue it
  const resumeSession = useCallback(
    (sessionId: string) => {
      abortAll();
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
      sessionIdRef.current = null;
      pendingFolderIdRef.current = folderId;
      setPendingStage(null);
      setPendingDetail?.(undefined);
      setSending(false);
    },
    [abortAll, setPendingStage, setPendingDetail]
  );

  const currentSessionId = useCallback(() => sessionIdRef.current, []);

  return { sendMessage, stopRequest, resetSession, resumeSession, startInFolder, sending, ensureSession, quotaMessage, setQuotaMessage, currentSessionId };
}
