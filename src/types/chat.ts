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
  /** what Quark did for this reply (searched, ran code…), with its sources */
  steps?: ChatStep[];
  /** questions with choices Quark asks before doing the work */
  clarify?: ClarifyCard;
  /** code runs (Forge) and document checks (Iris) */
  forge?: ForgeRun[];
  iris?: IrisCard[];
};

export type ChatStep = {
  id: string;
  tool: string;
  kind: string;
  state: "running" | "done" | "error" | "blocked";
  label: string;
  query?: string | null;
  sources?: { title: string; url: string }[];
  ms?: number;
};

export type ClarifyCard = { questions: { question: string; options: string[]; multi?: boolean }[] };

export type ForgeRun = {
  language?: string;
  exit_code?: number | null;
  timed_out?: boolean;
  stdout?: string;
  stderr?: string;
  duration_ms?: number;
  code?: string;
};

export type IrisCard = {
  kind?: "scan" | "verify";
  document_type?: string;
  pages?: number;
  risk_score?: number;
  risk_level?: string;
  risk_factors?: string[];
  mrz_valid?: boolean | null;
  duplicate?: boolean;
  fields?: Record<string, string>;
  decision?: string | null;
  face_similarity?: number | null;
};
