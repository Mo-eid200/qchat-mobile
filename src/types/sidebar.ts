// 🔧 هذه الأنواع مبنية على استنتاج من كود الويب (ChatSidebar.tsx)،
// مش منقولة حرفيًا من ملف types.ts الأصلي بعد. لما تبعت الملف
// الحقيقي (sidebar/types.ts) هنظبط الحقول بالظبط لو فيه فرق.

export type SessionItem = {
  id: string;
  title: string;
  pinned?: boolean;
  starred?: boolean;
  unread?: boolean;
  updatedAt?: string;
};

export type ProjectFolder = {
  id: string;
  title: string;
  chats?: SessionItem[];
};

// 🔧 placeholder -- الملف الأصلي عنده قيم محددة لـ VisionKey مش معروفة لسه
export type VisionKey = string;

export type SidebarEnvironment = "personal" | "workspace";

export type AgentSummary = {
  id: string;
  name: string;
  icon?: string;
};

export type WorkspaceSummary = {
  id: string;
  name: string;
  plan?: string;
  planName?: string | null;
  planId?: number | null;
  role?: string;
  walletBalance?: number;
  percentageUsed?: number;
  renewsAt?: string | null;
};
