import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { Icon } from "@/components/Icon";

export function SectionHeader({
  title,
  description,
  actions,
  icon,
  visible = true,
  stackActions = false,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  icon?: LucideIcon;
  visible?: boolean;
  stackActions?: boolean | "mobile";
}) {
  if (!visible) return null;
  return (
    <View
      className={
        "mb-4 gap-3 rounded-lg bg-brand-50 p-2 " +
        (stackActions === "mobile"
          ? "flex-col sm:flex-row sm:items-center"
          : stackActions
            ? "flex-col"
            : "flex-row flex-wrap items-center")
      }
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        {icon ? (
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-brand-100">
            <Icon icon={icon} size={16} tone="brand-600" />
          </View>
        ) : null}
        <View className="min-w-0 flex-1">
          <Text
            accessibilityRole="header"
            className="text-sm font-semibold leading-5 text-brand-900"
          >
            {title}
          </Text>
          {description ? (
            <Text className="mt-0.5 text-xs leading-5 text-muted">
              {description}
            </Text>
          ) : null}
        </View>
      </View>
      {actions ? (
        <View className="flex-row flex-wrap items-center gap-2">{actions}</View>
      ) : null}
    </View>
  );
}
