import { useState } from "react";
import { Link, usePathname, type Href } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Platform, ScrollView, View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { allowedMenus, type NavItem } from "@/config/authorizeMenus";
import { useAuth } from "@/context/AuthContext";
import { useMockData } from "@/hooks/useMockData";
import { ProspectStage, ConstructionStatus } from "@/enums";
import { Icon } from "@/components/Icon";
import { BrandLogo } from "@/components/BrandLogo";
import { BadgeCount } from "@/components/badge/BadgeCount";
import { AnimatedCollapse } from "@/components/animation/AnimatedCollapse";
import { MotionView } from "@/components/animation/MotionView";
import { motionTokens } from "@/config/motion";
import { useScrollIndicators } from "@/hooks/useScrollIndicators";
import { SidebarScrollCue } from "./SidebarScrollCue";
import { UserDropdown } from "./UserDropdown";

const focus =
  "web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-inset web:focus-visible:ring-brand-400";
export function AppSidebar({
  collapsed: pinnedCollapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const collapsed = pinnedCollapsed && !hovered;
  const scroll = useScrollIndicators();
  const { user } = useAuth(),
    pathname = usePathname(),
    data = useMockData();
  const menus = allowedMenus(user?.access ?? []);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const counts = {
    prospects: data.prospects.filter((p) => p.stage === ProspectStage.Inquiry)
      .length,
    construction: data.construction.filter(
      (c) => c.status === ConstructionStatus.Ongoing,
    ).length,
  };
  const renderItem = (item: NavItem, child = false) => {
    const active =
      pathname === item.path || pathname.startsWith(item.path + "/");
    const open = expanded[item.path] ?? true;
    return (
      <View key={item.path} className="mb-1">
        <View className="flex-row items-center gap-1">
          <Link href={item.path as Href} asChild>
            <Pressable
              onPress={onNavigate}
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              aria-current={pathname === item.path ? "page" : undefined}
              className={
                focus +
                " min-h-11 min-w-0 flex-1 flex-row items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-brand-900 active:bg-brand-800 " +
                (active ? "bg-brand-800" : "") +
                (collapsed ? " justify-center" : " justify-start")
              }
            >
              <Icon
                icon={item.icon}
                size={child ? 16 : 20}
                tone={active ? "secondary-300" : "brand-200"}
              />
              {!collapsed ? (
                <>
                  <Text
                    numberOfLines={1}
                    className={
                      "min-w-0 flex-1 " +
                      (child
                        ? "text-xs font-medium "
                        : "text-sm font-medium ") +
                      (active ? "text-white" : "text-brand-100")
                    }
                  >
                    {item.label}
                  </Text>
                  {item.badgeKey ? (
                    <BadgeCount
                      count={counts[item.badgeKey]}
                      label={item.label}
                    />
                  ) : null}
                </>
              ) : null}
            </Pressable>
          </Link>
          {item.children?.length && !collapsed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                (open ? "Collapse " : "Expand ") + item.label + " submenu"
              }
              accessibilityState={{ expanded: open }}
              onPress={() =>
                setExpanded((prev) => ({ ...prev, [item.path]: !open }))
              }
              className={
                focus +
                " h-11 w-8 items-center justify-center rounded-lg hover:bg-brand-900 active:bg-brand-800"
              }
            >
              <MotionView rotation={open ? 90 : 0}>
                <Icon icon={ChevronRight} size={16} tone="brand-200" />
              </MotionView>
            </Pressable>
          ) : null}
        </View>
        {item.children?.length ? (
          <AnimatedCollapse open={collapsed || open}>
            <View
              className={
                collapsed
                  ? "gap-1 pt-1"
                  : "ml-5 mt-1 gap-1 border-l border-brand-800 pl-2"
              }
            >
              {item.children.map((child) => renderItem(child, true))}
            </View>
          </AnimatedCollapse>
        ) : null}
      </View>
    );
  };
  return (
    <MotionView
      width={
        pinnedCollapsed
          ? motionTokens.sidebarCollapsed
          : motionTokens.sidebarExpanded
      }
      className="relative z-30 h-full overflow-visible"
    >
      <View
        className="h-full flex-1"
        onPointerEnter={(event) => {
          if (
            Platform.OS === "web" &&
            event.nativeEvent.pointerType !== "touch"
          )
            setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
      >
        <MotionView
          width={
            collapsed
              ? motionTokens.sidebarCollapsed
              : motionTokens.sidebarExpanded
          }
          className="absolute bottom-0 left-0 top-0 h-full overflow-hidden bg-brand-950"
        >
          <View
            className={
              "min-h-[96px] justify-center border-b border-brand-800 px-4 py-5 " +
              (collapsed ? "items-center" : "")
            }
          >
            <BrandLogo compact={collapsed} />
          </View>
          <View className="relative min-h-0 flex-1">
            <ScrollView
              accessibilityLabel="Sidebar navigation"
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              onLayout={(event) =>
                scroll.onLayout(event.nativeEvent.layout.height)
              }
              onContentSizeChange={(_, height) =>
                scroll.onContentSizeChange(height)
              }
              onScroll={(event) =>
                scroll.onScroll(event.nativeEvent.contentOffset.y)
              }
              scrollEventThrottle={16}
              className="min-h-0 flex-1"
              contentContainerClassName="p-3 pt-5"
            >
              {menus.map((item) => renderItem(item))}
            </ScrollView>
            {scroll.up ? <SidebarScrollCue direction="up" /> : null}
            {scroll.down ? <SidebarScrollCue direction="down" /> : null}
          </View>
          <View className="relative border-t border-brand-800 p-3">
            <UserDropdown sidebar compact={collapsed} />
          </View>
        </MotionView>
      </View>
    </MotionView>
  );
}
