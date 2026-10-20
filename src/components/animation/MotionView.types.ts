import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
export interface MotionViewProps {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  width?: number;
  effect?: "fade" | "drawer" | "dialog";
  rotation?: number;
}
