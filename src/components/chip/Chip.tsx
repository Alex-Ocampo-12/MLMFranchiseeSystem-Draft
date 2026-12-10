import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import type { LucideIcon } from "lucide-react-native";
import { Text } from "@/components/typography/Text";
import { Icon } from "@/components/Icon";
import { PulseDot } from "./PulseDot";
export interface ChipProps {
  label: string;
  color?:
  | "primary"
  | "secondary"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "brand"
  | "default"
  | "product"
  | "service"
  | "rental";
  variant?: "filled" | "outlined";
  colorClass?: string;
  className?: string;
  labelClassName?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  dot?: boolean;
  dotPulse?: boolean;
  selected?: boolean;
  onPress?: () => void;
}
const palettes = {
  primary: {
    filled: "border-brand-600 bg-brand-600",
    outlined: "border-brand-400 bg-transparent",
    text: "text-brand-700",
    tone: "brand-700",
    dot: "bg-brand-500",
  },
  secondary: {
    filled: "border-secondary-200 bg-secondary-100",
    outlined: "border-secondary-300 bg-transparent",
    text: "text-secondary-800",
    tone: "secondary-800",
    dot: "bg-secondary-600",
  },
  success: {
    filled: "border-emerald-200 bg-emerald-50",
    outlined: "border-emerald-400 bg-transparent",
    text: "text-emerald-800",
    tone: "brand-700",
    dot: "bg-emerald-500",
  },
  error: {
    filled: "border-red-200 bg-red-50",
    outlined: "border-red-400 bg-transparent",
    text: "text-error",
    tone: "error",
    dot: "bg-red-500",
  },
  warning: {
    filled: "border-amber-200 bg-amber-50",
    outlined: "border-amber-400 bg-transparent",
    text: "text-amber-800",
    tone: "secondary-800",
    dot: "bg-amber-500",
  },
  info: {
    filled: "border-sky-200 bg-sky-50",
    outlined: "border-sky-400 bg-transparent",
    text: "text-sky-800",
    tone: "info",
    dot: "bg-sky-500",
  },
  default: {
    filled: "border-line bg-canvas",
    outlined: "border-line bg-transparent",
    text: "text-muted",
    tone: "muted",
    dot: "bg-slate-400",
  },
  product: {
    filled: "border-brand-200 bg-brand-100",
    outlined: "border-brand-400 bg-transparent",
    text: "text-brand-800",
    tone: "brand-700",
    dot: "bg-brand-500",
  },
  service: {
    filled: "border-secondary-200 bg-secondary-100",
    outlined: "border-secondary-400 bg-transparent",
    text: "text-secondary-800",
    tone: "secondary-800",
    dot: "bg-secondary-500",
  },
  rental: {
    filled: "border-brand-100 bg-brand-50",
    outlined: "border-brand-300 bg-transparent",
    text: "text-brand-700",
    tone: "brand-700",
    dot: "bg-brand-400",
  },
};
export function Chip({
  label,
  color = "default",
  variant = "filled",
  colorClass,
  className = "",
  labelClassName = "",
  disabled = false,
  icon,
  iconPosition = "left",
  dot,
  dotPulse,
  selected,
  onPress,
}: ChipProps) {
  const palette = palettes[color === "brand" ? "primary" : color],
    inverse =
      (color === "primary" || color === "brand") && variant === "filled";
  const classes =
    "self-start flex-row items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 " +
    (colorClass ?? palette[variant]) +
    (disabled ? " opacity-50 " : " ") +
    className;
  const textOverride = colorClass
    ?.split(/\s+/)
    .filter((value) => value.startsWith("text-"))
    .join(" ");
  const content = (
    <>
      {icon && iconPosition === "left" ? (
        <Icon
          icon={icon}
          size={12}
          tone={inverse ? "brand-25" : palette.tone}
        />
      ) : null}
      {dot ? (
        <PulseDot
          pulse={!!dotPulse && !disabled}
          className={inverse ? "bg-white" : palette.dot}
        />
      ) : null}
      <Text
        className={
          "text-xs font-medium " +
          (textOverride || (inverse ? "text-white" : palette.text)) +
          " " +
          labelClassName
        }
      >
        {label}
      </Text>
      {icon && iconPosition === "right" ? (
        <Icon
          icon={icon}
          size={12}
          tone={inverse ? "brand-25" : palette.tone}
        />
      ) : null}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      className={
        classes +
        " min-h-11 px-3 web:transition-opacity hover:opacity-80 active:opacity-70 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-offset-2"
      }
    >
      {content}
    </Pressable>
  ) : (
    <View className={classes}>{content}</View>
  );
}
export default Chip;
