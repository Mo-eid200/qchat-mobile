export type ChatRole = "user" | "assistant";

export type ChatFile = { url: string; name?: string; mimeType?: string; size?: number };

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  createdAt: number;
  // true while the reply is still arriving
  streaming?: boolean;
  /** photos sent with a message, or images Quark made */
  images?: string[];
  /** videos Quark made */
  videos?: string[];
  /** files sent with a message, or documents Quark made */
  files?: ChatFile[];
  /**
   * "limit": today's free messages or the Q-Power balance ran out — shown
   * as an upgrade card, not a reply. "error": a reply that couldn't be made.
   */
  kind?: "text" | "limit" | "error";
  /** changes Quark prepared in a connected app, waiting for Confirm */
  actions?: import("../lib/api/plugins").ConnectorAction[];
};
