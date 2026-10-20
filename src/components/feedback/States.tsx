import { Inbox, TriangleAlert } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Icon } from "@/components/Icon";
import { Button } from "@/components/form/Button";
export function EmptyState({
  title = "No records found",
  description = "Try another search or clear your filters.",
  onReset,
}: {
  title?: string;
  description?: string;
  onReset?: () => void;
}) {
  return (
    <View className="items-center gap-3 px-6 py-14">
      <View className="rounded-lg bg-brand-50 p-4">
        <Icon icon={Inbox} size={28} tone="brand-600" />
      </View>
      <Text className="text-base font-semibold text-ink">{title}</Text>
      <Text className="max-w-sm text-center text-sm leading-6 text-muted">
        {description}
      </Text>
      {onReset ? (
        <Button variant="outline" onPress={onReset}>
          Clear search & filters
        </Button>
      ) : null}
    </View>
  );
}
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View accessibilityRole="alert" className="items-center gap-3 p-8">
      <Icon icon={TriangleAlert} size={26} />
      <Text className="text-center text-sm leading-6 text-red-700">
        {message}
      </Text>
      <Button variant="outline" onPress={onRetry}>
        Try again
      </Button>
    </View>
  );
}
