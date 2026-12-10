import { Link } from "expo-router";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { PageMeta } from "@/components/breadcrumb/PageMeta";
export default function NotFound() {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-canvas p-8">
      <PageMeta title="Page not found" />
      <Text className="text-4xl font-bold text-brand-700">404</Text>
      <Text className="text-lg font-semibold text-ink">
        This page is not available.
      </Text>
      <Link
        href="/dashboard"
        className="p-3 text-sm font-semibold text-brand-700"
      >
        Return to Dashboard
      </Link>
    </View>
  );
}
