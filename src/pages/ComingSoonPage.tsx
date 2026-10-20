import { router, usePathname } from "expo-router";
import { View } from "react-native";
import { Construction } from "lucide-react-native";
import { Text } from "@/components/typography/Text";
import { routeTrail } from "@/config/authorizeMenus";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { Icon } from "@/components/Icon";
export function ComingSoonPage() {
  const pathname = usePathname(),
    trail = routeTrail(pathname);
  const item = trail[trail.length - 1],
    title = item?.path === pathname ? item.label : "Coming soon";
  return (
    <ScreenContainer>
      <PageBreadcrumb
        pageTitle={title}
        subtitle="This module is included in the navigation and is planned for the next phase."
      />
      <View className="flex-1 items-center justify-center rounded-lg border border-dashed border-line bg-white px-6 py-16">
        <View className="mb-5 rounded-lg bg-brand-50 p-4">
          <Icon icon={item?.icon ?? Construction} size={32} tone="brand-600" />
        </View>
        <Text className="text-2xl font-semibold text-ink">{title}</Text>
        <Text className="mt-3 font-secondary text-sm font-medium text-brand-700">
          Coming soon
        </Text>
        <Text className="mb-6 mt-3 max-w-md text-center text-sm leading-6 text-muted">
          We’re preparing this module. Check back for updates.
        </Text>
        <Button variant="outline" onPress={() => router.replace("/dashboard")}>
          Return to Dashboard
        </Button>
      </View>
    </ScreenContainer>
  );
}
