import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
export interface DropdownItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  selected?: boolean;
  disabled?: boolean;
  danger?: boolean;
}
export interface DropdownProps {
  label: string;
  trigger: ReactNode;
  header?: ReactNode;
  items: DropdownItem[];
  placement?: "top" | "bottom";
  align?: "start" | "end";
  dark?: boolean;
}
