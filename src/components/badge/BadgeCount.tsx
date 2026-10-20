import { View } from "react-native";
import { Text } from "@/components/typography/Text";
export function BadgeCount({
  count,
  label = "items",
  showZero = false,
}: {
  count?: number;
  label?: string;
  showZero?: boolean;
}) {
  if (count == null || count < 0 || (!showZero && count === 0)) return null;
  return (
    <View
      accessibilityLabel={count + " " + label}
      className="min-h-5 min-w-5 items-center justify-center rounded-lg bg-secondary-100 px-1.5"
    >
      <Text className="text-xs font-bold text-secondary-800">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}
