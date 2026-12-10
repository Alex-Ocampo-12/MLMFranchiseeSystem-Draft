import { useToken } from "@/hooks/useToken";
import type { LucideIcon } from "lucide-react-native";
export { useToken } from "@/hooks/useToken";
export function Icon({
  icon: Glyph,
  size = 20,
  tone = "muted",
}: {
  icon: LucideIcon;
  size?: number;
  tone?: string;
}) {
  const color = useToken(tone);
  return <Glyph size={size} color={color} strokeWidth={2} aria-hidden />;
}
