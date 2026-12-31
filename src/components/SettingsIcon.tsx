import { Ink } from "@/components/ink";

/** Settings, in OpenQCore ink. */
export default function SettingsIcon({ size = 22, color = "#fff" }: { size?: number; color?: string }) {
  return <Ink name="settings" size={size} color={color} />;
}
