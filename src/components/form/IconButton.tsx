import { ActivityIndicator, View, type PressableProps } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import type { LucideIcon } from "lucide-react-native";
import { Icon, useToken } from "@/components/Icon";
import { BadgeCount } from "@/components/badge/BadgeCount";
import { Text } from "@/components/typography/Text";

export interface IconButtonProps extends Omit<
  PressableProps,
  "children" | "className"
> {
  tooltipTitle: string;
  icon: LucideIcon;
  color?: "green" | "red" | "blue" | "orange" | "purple";
  isLoading?: boolean;
  badgeCount?: number;
  className?: string;
  showLabel?: boolean;
}
const tones = {
  green: "brand-700",
  red: "error",
  blue: "info",
  orange: "secondary-800",
  purple: "accent",
};
const styles = {
  green: "border-brand-300 bg-brand-50 hover:bg-brand-100 active:bg-brand-200",
  red: "border-red-300 bg-red-50 hover:bg-red-100 active:bg-red-200",
  blue: "border-sky-300 bg-sky-50 hover:bg-sky-100 active:bg-sky-200",
  orange:
    "border-secondary-300 bg-secondary-50 hover:bg-secondary-100 active:bg-secondary-200",
  purple:
    "border-purple-300 bg-purple-50 hover:bg-purple-100 active:bg-purple-200",
};
export function IconButton({
  tooltipTitle,
  icon,
  color = "blue",
  isLoading,
  disabled,
  badgeCount = 0,
  className = "",
  showLabel = false,
  ...props
}: IconButtonProps) {
  const spinner = useToken(tones[color]);
  return (
    <View className="relative">
      <Pressable
        {...props}
        accessibilityRole="button"
        accessibilityLabel={tooltipTitle}
        accessibilityHint={tooltipTitle}
        accessibilityState={{
          disabled: !!disabled || !!isLoading,
          busy: !!isLoading,
        }}
        disabled={disabled || isLoading}
        className={
          "min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-dashed p-2 web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-offset-2 " +
          (disabled || isLoading
            ? "border-line bg-canvas opacity-50 "
            : styles[color] + " ") +
          className
        }
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={spinner} />
        ) : (
          <Icon icon={icon} size={16} tone={tones[color]} />
        )}
        {showLabel ? (
          <Text className="text-xs text-ink">{tooltipTitle}</Text>
        ) : null}
      </Pressable>
      {badgeCount > 0 ? (
        <View className="absolute -right-2 -top-2">
          <BadgeCount count={badgeCount} label={tooltipTitle} />
        </View>
      ) : null}
    </View>
  );
}
