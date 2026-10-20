import { View } from "react-native";
import { Text } from "@/components/typography/Text";
export function Label({
  children,
  required,
  nativeID,
}: {
  children: string;
  required?: boolean;
  nativeID?: string;
}) {
  return (
    <View className="mb-1.5 flex-row">
      <Text
        nativeID={nativeID}
        className="text-sm font-medium leading-5 text-ink"
      >
        {children}
        {required ? <Text className="text-red-700"> *</Text> : null}
      </Text>
    </View>
  );
}
