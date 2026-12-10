import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import type { LucideIcon } from "lucide-react-native";
import { Icon } from "@/components/Icon";
export function CardCount({
  title,
  count,
  description,
  icon,
  selected,
  onPress,
}: {
  title: string;
  count: number | string;
  description?: string;
  icon: LucideIcon;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={{ selected }}
      className={
        "web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-w-[145px] flex-1 rounded-lg border bg-white p-5 " +
        (selected ? "border-brand-500 bg-brand-50" : "border-line")
      }
    >
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <Text className="flex-1 text-sm font-medium text-muted">{title}</Text>
        <View className="rounded-lg bg-brand-50 p-2">
          <Icon icon={icon} size={17} tone="brand-700" />
        </View>
      </View>
      <Text className="text-2xl font-semibold tracking-tight text-ink">
        {count}
      </Text>
      {description ? (
        <Text className="mt-1 text-xs leading-5 text-muted">{description}</Text>
      ) : null}
    </Pressable>
  );
}
