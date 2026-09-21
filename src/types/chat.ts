export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
  createdAt: number;
  // 🔧 true طول ما الرد لسه بيتكوّن (كلمة بكلمة) -- بيتحول false
  // لما آخر كلمة توصل.
  streaming?: boolean;
};
