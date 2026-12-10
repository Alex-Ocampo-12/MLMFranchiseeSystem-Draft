import { View } from "react-native";
import { Text } from "@/components/typography/Text";

export function Label({
  children,
  required,
  nativeID,
  className = "",
}: {
  children: string;
  required?: boolean;
  nativeID?: string;
  className?: string;
}) {
  const textClassName =
    "text-sm font-medium leading-5 " + (className || "text-ink");
  return (
    <View className="mb-1.5 flex-row">
      <Text nativeID={nativeID} className={textClassName}>
        {children}
        {required ? <Text className="text-red-700"> *</Text> : null}
      </Text>
    </View>
  );
}
