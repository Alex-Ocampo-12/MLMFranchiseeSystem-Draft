import { AlertTriangle } from "lucide-react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/typography/Text";
import { View } from "react-native";

export function ErrorField({ message }: { message: string }) {
  return (
    <View
      accessibilityRole="alert"
      className="flex-row items-start gap-2 rounded-lg border border-red-500/50 bg-red-300/25 p-3"
    >
      <View className="pt-0.5">
        <Icon icon={AlertTriangle} size={14} tone="error" />
      </View>
      <Text className="flex-1 text-xs leading-5 text-red-700">{message}</Text>
    </View>
  );
}