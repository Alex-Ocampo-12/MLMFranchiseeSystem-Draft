import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Button } from "@/components/form/Button";
import { UserDropdown } from "./UserDropdown";
export function AppHeader({
  onToggleSidebar,
  collapsed,
  isDesktop,
  drawerOpen,
}: {
  onToggleSidebar: () => void;
  collapsed: boolean;
  isDesktop: boolean;
  drawerOpen: boolean;
}) {
  return (
    <View className="z-20 min-h-[76px] flex-row items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6 xl:px-8">
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        <Button
          variant="outline"
          icon={isDesktop ? (collapsed ? PanelLeftOpen : PanelLeftClose) : Menu}
          iconPosition="icon-only"
          iconSize={20}
          accessibilityLabel={
            isDesktop
              ? collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
              : drawerOpen
                ? "Close navigation"
                : "Open navigation"
          }
          accessibilityState={{ expanded: isDesktop ? !collapsed : drawerOpen }}
          onPress={onToggleSidebar}
        />
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-semibold text-brand-900"
          >
            Franchise Manager
          </Text>
          <Text
            numberOfLines={1}
            className="mt-0.5 hidden font-secondary text-xs text-muted sm:flex"
          >
            Marinduqueño’s Litson Manok
          </Text>
        </View>
      </View>
      <View>
        <UserDropdown compact />
      </View>
    </View>
  );
}
