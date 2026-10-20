import { ActivityIndicator, type PressableProps } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import type { LucideIcon } from "lucide-react-native";
import { Icon, useToken } from "@/components/Icon";

export interface ButtonProps extends Omit<
  PressableProps,
  "children" | "className"
> {
  children?: string;
  variant?: "primary" | "outline" | "striped-outline" | "text" | "danger";
  color?: "primary" | "secondary" | "red";
  size?: "xs" | "sm" | "md";
  icon?: LucideIcon;
  iconPosition?: "start" | "end" | "icon-only";
  iconSize?: number;
  loading?: boolean;
  className?: string;
}

const colors = {
  primary: {
    primary: "border-brand-600 bg-brand-600",
    outline: "border-brand-300 bg-white",
    "striped-outline": "border-dashed border-brand-400 bg-transparent",
    text: "border-transparent bg-transparent",
    interaction: {
      primary: "hover:border-brand-700 hover:bg-brand-700 active:bg-brand-800",
      outline: "hover:border-brand-500 hover:bg-brand-50 active:bg-brand-100",
      "striped-outline": "hover:bg-brand-50 active:bg-brand-100",
      text: "hover:bg-brand-50 active:bg-brand-100",
    },
  },
  secondary: {
    primary: "border-secondary-200 bg-secondary-100",
    outline: "border-secondary-300 bg-white",
    "striped-outline": "border-dashed border-secondary-300 bg-transparent",
    text: "border-transparent bg-transparent",
    interaction: {
      primary:
        "hover:border-secondary-300 hover:bg-secondary-200 active:bg-secondary-300",
      outline:
        "hover:border-secondary-400 hover:bg-secondary-50 active:bg-secondary-100",
      "striped-outline": "hover:bg-secondary-50 active:bg-secondary-100",
      text: "hover:bg-secondary-50 active:bg-secondary-100",
    },
  },
  red: {
    primary: "border-red-700 bg-red-700",
    outline: "border-red-300 bg-white",
    "striped-outline": "border-dashed border-red-400 bg-transparent",
    text: "border-transparent bg-transparent",
    interaction: {
      primary: "hover:border-red-800 hover:bg-red-800 active:bg-red-900",
      outline: "hover:border-red-500 hover:bg-red-50 active:bg-red-100",
      "striped-outline": "hover:bg-red-50 active:bg-red-100",
      text: "hover:bg-red-50 active:bg-red-100",
    },
  },
} as const;
const sizes = {
  xs: "min-h-11 px-3 py-2",
  sm: "min-h-11 px-4 py-2.5",
  md: "min-h-12 px-5 py-3",
};

export function Button({
  children,
  variant = "primary",
  color = "primary",
  size = "xs",
  icon,
  iconPosition = "start",
  iconSize = 16,
  loading = false,
  disabled = false,
  accessibilityLabel,
  accessibilityState,
  className = "",
  ...props
}: ButtonProps) {
  const palette = variant === "danger" ? "red" : color;
  const appearance = variant === "danger" ? "primary" : variant;
  const blocked = disabled || loading;
  const iconOnly = iconPosition === "icon-only";
  const inverse = appearance === "primary" && palette !== "secondary";
  const tone = inverse
    ? "brand-25"
    : palette === "secondary"
      ? "secondary-800"
      : palette === "red"
        ? "error"
        : "brand-700";
  const spinner = useToken(tone);
  const textColor = inverse
    ? "text-white"
    : palette === "secondary"
      ? "text-secondary-800"
      : palette === "red"
        ? "text-error"
        : "text-brand-700";
  const iconSlot = loading ? (
    <ActivityIndicator size="small" color={spinner} />
  ) : icon ? (
    <Icon icon={icon} size={iconSize} tone={tone} />
  ) : null;
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? children}
      accessibilityState={{
        ...accessibilityState,
        disabled: blocked,
        busy: loading,
      }}
      disabled={blocked}
      className={
        "flex-row items-center justify-center gap-2 rounded-lg border web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-offset-2 " +
        (iconOnly ? "h-11 w-11 p-0 " : sizes[size] + " ") +
        colors[palette][appearance] +
        " " +
        (blocked
          ? "opacity-50 web:cursor-not-allowed "
          : colors[palette].interaction[appearance] + " ") +
        className
      }
    >
      {iconPosition !== "end" ? iconSlot : null}
      {!iconOnly && children ? (
        <Text className={"text-sm font-medium leading-5 " + textColor}>
          {children}
        </Text>
      ) : null}
      {iconPosition === "end" ? iconSlot : null}
    </Pressable>
  );
}
