import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { Icon } from "@/components/Icon";
export function SidebarScrollCue({ direction }: { direction: "up" | "down" }) {
  const reduced = useReducedMotion();
  return (
    <div
      aria-hidden
      data-sidebar-scroll-cue={direction}
      className="pointer-events-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        ...(direction === "up" ? { top: 0 } : { bottom: 0 }),
        zIndex: 10,
        height: 40,
        display: "flex",
        alignItems: direction === "up" ? "flex-start" : "flex-end",
        justifyContent: "center",
        paddingBlock: 4,
        background:
          "linear-gradient(" +
          (direction === "up" ? "to bottom" : "to top") +
          ", rgb(var(--brand-950)) 0%, rgb(var(--brand-950) / .8) 48%, transparent 100%)",
      }}
    >
      <motion.div
        animate={{
          y: reduced ? 0 : direction === "up" ? [2, -2, 2] : [-2, 2, -2],
        }}
        transition={{
          duration: 1.5,
          repeat: reduced ? 0 : Infinity,
          ease: "easeInOut",
        }}
      >
        <Icon
          icon={direction === "up" ? ChevronUp : ChevronDown}
          size={18}
          tone="secondary-300"
        />
      </motion.div>
    </div>
  );
}
