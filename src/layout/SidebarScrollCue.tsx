import { ChevronDown, ChevronUp } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/Icon";
export function SidebarScrollCue({ direction }: { direction: "up" | "down" }) {
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        ...(direction === "up" ? { top: 0 } : { bottom: 0 }),
        height: 36,
        zIndex: 10,
        alignItems: "center",
        justifyContent: "center",
      }}
      className="bg-brand-950/95"
    >
      <Icon
        icon={direction === "up" ? ChevronUp : ChevronDown}
        size={18}
        tone="secondary-300"
      />
    </View>
  );
}
