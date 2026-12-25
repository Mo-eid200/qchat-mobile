import { apiRequest } from "./client";

export type ReportReason = "offensive" | "harmful" | "sexual" | "hateful" | "false" | "privacy" | "other";

/** Flags an AI reply for review (POST /api/v1/reports). */
export async function reportReply(body: {
  reason: ReportReason;
  note?: string;
  sessionId?: string | null;
  messageId?: string;
  excerpt?: string;
}): Promise<boolean> {
  try {
    await apiRequest("/api/v1/reports", {
      method: "POST",
      body: {
        reason: body.reason,
        note: body.note || undefined,
        session_id: body.sessionId || undefined,
        message_id: body.messageId,
        excerpt: body.excerpt?.slice(0, 1500),
        client: "qchat-mobile",
      },
    });
    return true;
  } catch {
    return false;
  }
}
