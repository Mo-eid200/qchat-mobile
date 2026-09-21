import { useBootstrapQuery } from "./useBootstrapQuery";

// 🔧 بقت بتاخد من نفس الـ Bootstrap الموحّد -- نداء واحد بس وقت
// الدخول بيغطي المستخدم والـ Workspaces مع بعض.
export function useCurrentUserQuery() {
  const bootstrapQuery = useBootstrapQuery();
  return {
    ...bootstrapQuery,
    data: bootstrapQuery.data?.user ?? null,
  };
}
