import { ActivityIndicator, View } from "react-native";
import { Text } from "@/components/typography/Text";
import { BrandLogo } from "@/components/BrandLogo";
import { useToken } from "@/components/Icon";
export function LoadingScreen() {
  const color = useToken("brand-600");
  return (
    <View className="flex-1 items-center justify-center gap-6 bg-canvas">
      <View className="w-64">
        <BrandLogo />
      </View>
      <ActivityIndicator color={color} />
      <Text className="text-sm text-muted">Preparing your workspace…</Text>
    </View>
  );
}
