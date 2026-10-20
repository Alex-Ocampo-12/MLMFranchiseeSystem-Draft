import { motion, useReducedMotion } from "framer-motion";
import type { PropsWithChildren } from "react";
import { motionTokens } from "@/config/motion";
export function AnimatedCollapse({
  open,
  children,
}: PropsWithChildren<{ open: boolean }>) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={false}
      inert={!open}
      aria-hidden={!open}
      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={{
        duration: reduced ? 0 : motionTokens.normal / 1000,
        ease: "easeInOut",
      }}
      style={{ overflow: "hidden", flexShrink: 0 }}
    >
      {children}
    </motion.div>
  );
}
