import { motion, useReducedMotion } from "framer-motion";
import type { CSSProperties } from "react";
import { StyleSheet } from "react-native";
import { motionTokens } from "@/config/motion";
import type { MotionViewProps } from "./MotionView.types";
export function MotionView({
  children,
  className,
  style,
  width,
  effect,
  rotation,
}: MotionViewProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={
        effect && !reduced
          ? {
            opacity: 0,
            x: effect === "drawer" ? -32 : 0,
            y: effect === "fade" ? 6 : 0,
            scale: effect === "dialog" ? 0.98 : 1,
          }
          : false
      }
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        ...(width === undefined ? {} : { width }),
        ...(rotation === undefined ? {} : { rotate: rotation }),
      }}
      transition={{
        duration: reduced ? 0 : motionTokens.normal / 1000,
        ease: [0.2, 0, 0, 1],
      }}
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        minWidth: 0,
        ...(width === undefined ? {} : { flexShrink: 0 }),
        ...(StyleSheet.flatten(style) as CSSProperties),
      }}
    >
      {children}
    </motion.div>
  );
}
