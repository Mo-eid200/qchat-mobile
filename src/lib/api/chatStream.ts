import { API_BASE_URL } from "./authApi";

const CHAT_API_PREFIX = "/api/v1";

export type StreamMessage = { role: "user" | "assistant" | "system"; content: string };

export type ChatStreamParams = {
  token: string;
  sessionId: string;
  model: string;
  messages: StreamMessage[];
  spaceType: string;
  workspaceId?: string | null;
  agentId?: string | null;
  effort?: string;
  onDelta: (deltaText: string) => void;
  onImages?: (images: string[]) => void;
  onDone: () => void;
  onError: (message: string) => void;
};

export type ChatStreamHandle = { abort: () => void };

// 🔧 XMLHttpRequest بدل fetch+getReader() -- الدعم لقراءة الـ Response
// تدريجيًا عن طريق getReader() مش مضمون بنفس الشكل في React Native
// زي المتصفح. onprogress بيدّي النص المتراكم كل مرة، وإحنا بنطلع بس
// الجزء الجديد (الفرق في الطول) -- نفس فكرة SSE بالظبط، بس بطريقة
// أضمن توافقًا مع بيئة RN.
export function streamChatCompletion(params: ChatStreamParams): ChatStreamHandle {
  const {
    token, sessionId, model, messages, spaceType, workspaceId, agentId, effort,
    onDelta, onImages, onDone, onError,
  } = params;

  const xhr = new XMLHttpRequest();
  let processedLength = 0;
  let buffer = "";

  xhr.open("POST", `${API_BASE_URL}${CHAT_API_PREFIX}/chat/completions`);
  xhr.setRequestHeader("Content-Type", "application/json");
  xhr.setRequestHeader("Authorization", `Bearer ${token}`);
  xhr.setRequestHeader("X-Space-Type", spaceType);
  xhr.setRequestHeader("X-Scope-Type", spaceType);
  if (workspaceId) xhr.setRequestHeader("X-Workspace-ID", workspaceId);
  if (agentId) xhr.setRequestHeader("X-Agent-ID", agentId);

  function processBuffer() {
    let boundary: number;
    while ((boundary = buffer.indexOf("\n\n")) !== -1) {
      const chunk = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);

      if (!chunk.startsWith("data:")) continue;
      const data = chunk.replace("data:", "").trim();
      if (!data || data === "[DONE]") continue;

      try {
        const json = JSON.parse(data);
        const images = json?.choices?.[0]?.delta?.payload?.images || json?.payload?.images || [];
        if (images?.length > 0) {
          onImages?.(images);
          continue;
        }

        const delta = json?.choices?.[0]?.delta?.content;
        if (delta) onDelta(delta);
      } catch {
        // skip malformed chunk
      }
    }
  }

  xhr.onprogress = () => {
    const newText = xhr.responseText.slice(processedLength);
    processedLength = xhr.responseText.length;
    buffer += newText;
    processBuffer();
  };

  xhr.onload = () => {
    if (xhr.status < 200 || xhr.status >= 300) {
      onError(xhr.responseText || `API error ${xhr.status}`);
      return;
    }
    // 🔧 آخر معالجة للـ buffer المتبقي بعد اكتمال الطلب (لو فيه جزء
    // آخر وصل بدون \n\n في الآخر).
    processBuffer();
    onDone();
  };

  xhr.onerror = () => onError("Network error");
  xhr.ontimeout = () => onError("Request timed out");

  // 🔧 الباك إند بيرفض أي حقل مش متعرّف عليه بالكامل (Validation
  // صارمة) -- effort اتشالت من الطلب الفعلي لحد ما الباك إند يدعمها
  // رسميًا. الواجهة (اختيار Effort) لسه شغالة، بس مش بتتبعت للسيرفر
  // دلوقتي.
  xhr.send(
    JSON.stringify({
      model,
      session_id: sessionId,
      messages: messages.slice(-20),
      stream: true,
    })
  );

  return {
    abort: () => xhr.abort(),
  };
}
