import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  size?: "sm" | "md" | "lg";
  children: ReactNode;
  busy?: boolean;
}
