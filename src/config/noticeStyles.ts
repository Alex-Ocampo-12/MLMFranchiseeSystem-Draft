import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  CircleX,
  Info,
  type LucideIcon,
} from "lucide-react-native";
import type { NoticeType } from "@/types/notice";

export interface NoticeAppearance {
  icon: LucideIcon;
  iconTone: string;
  wrapperClassName: string;
  textClassName: string;
  iconBoxClassName: string;
  accentTone: string;
}

export const noticeStyles: Record<NoticeType, NoticeAppearance> = {
  alert: {
    icon: AlertTriangle,
    iconTone: "secondary-700",
    wrapperClassName: "border-secondary-300 bg-secondary-50",
    textClassName: "text-secondary-900",
    iconBoxClassName: "border-secondary-300 bg-secondary-100",
    accentTone: "secondary-600",
  },
  error: {
    icon: CircleX,
    iconTone: "error",
    wrapperClassName: "border-red-300 bg-red-50",
    textClassName: "text-red-800",
    iconBoxClassName: "border-red-200 bg-red-100",
    accentTone: "error",
  },
  info: {
    icon: Info,
    iconTone: "info",
    wrapperClassName: "border-blue-300 bg-blue-50",
    textClassName: "text-blue-900",
    iconBoxClassName: "border-blue-200 bg-blue-100",
    accentTone: "info",
  },
  neutral: {
    icon: CircleHelp,
    iconTone: "muted",
    wrapperClassName: "border-line bg-canvas",
    textClassName: "text-ink",
    iconBoxClassName: "border-line bg-brand-25",
    accentTone: "muted",
  },
  positive: {
    icon: CheckCircle2,
    iconTone: "brand-700",
    wrapperClassName: "border-brand-300 bg-brand-50",
    textClassName: "text-brand-800",
    iconBoxClassName: "border-brand-200 bg-brand-100",
    accentTone: "brand-600",
  },
};
