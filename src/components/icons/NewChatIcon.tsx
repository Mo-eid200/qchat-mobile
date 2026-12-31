import { Ink } from "@/components/ink";

/** New chat: a bubble with a plus, in OpenQCore ink. */
export default function NewChatIcon({ size = 20, color = "#e5e5e7" }: { size?: number; color?: string }) {
  return <Ink name="chatnew" size={size} color={color} />;
}
