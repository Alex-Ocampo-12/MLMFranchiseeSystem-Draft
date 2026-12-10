import { useEffect, useState, type PropsWithChildren } from "react";
import { Redirect, router, usePathname } from "expo-router";
import { Modal, View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { routeTrail } from "@/config/authorizeMenus";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { AppSidebar } from "./AppSidebar";
import { AppContentScroller } from "./AppContentScroller";
import { AppHeader } from "./AppHeader";
import { LoadingScreen } from "@/pages/LoadingScreen";
import { Button } from "@/components/form/Button";
import { MotionView } from "@/components/animation/MotionView";
import { useAppReducedMotion } from "@/hooks/useAppReducedMotion";
export function AppLayout({ children }: PropsWithChildren) {
  const reduced = useAppReducedMotion();
  const { user, loading, can, setReturnTo } = useAuth(),
    pathname = usePathname(),
    { isDesktop } = useResponsiveLayout();
  const [collapsed, setCollapsed] = useState(false),
    [drawerOpen, setDrawerOpen] = useState(false);
  useEffect(() => {
    if (!loading && !user && pathname !== "/") setReturnTo(pathname);
  }, [loading, user, pathname, setReturnTo]);
  const [lastLocation, setLastLocation] = useState(
    pathname + String(isDesktop),
  );
  if (lastLocation !== pathname + String(isDesktop)) {
    setLastLocation(pathname + String(isDesktop));
    setDrawerOpen(false);
  }
  if (loading) return <LoadingScreen />;
  if (!user) return <Redirect href="/login" />;
  const trail = routeTrail(pathname),
    required = trail[trail.length - 1]?.access;

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="min-h-0 flex-1 overflow-hidden bg-canvas"
    >
      <View className="min-h-0 flex-1 flex-row">
        {isDesktop ? <AppSidebar collapsed={collapsed} /> : null}
        <View className="min-h-0 min-w-0 flex-1">
          <AppHeader
            isDesktop={isDesktop}
            collapsed={collapsed}
            drawerOpen={drawerOpen}
            onToggleSidebar={() =>
              isDesktop
                ? setCollapsed((value) => !value)
                : setDrawerOpen((value) => !value)
            }
          />
          <AppContentScroller>
            {required && !can(required) ? (
              <View className="flex-1 items-center justify-center gap-4 bg-canvas p-8">
                <Text className="text-lg font-bold text-ink">
                  This page is unavailable for your role.
                </Text>
                <Button onPress={() => router.replace("/dashboard")}>
                  Return to Dashboard
                </Button>
              </View>
            ) : (
              children
            )}
          </AppContentScroller>
        </View>
        <Modal
          transparent
          visible={drawerOpen && !isDesktop}
          animationType={reduced ? "none" : "fade"}
          onRequestClose={() => setDrawerOpen(false)}
        >
          <View className="flex-1 flex-row bg-black/40">
            <MotionView effect="drawer">
              <SafeAreaView
                edges={["top", "bottom"]}
                className="flex-1 bg-brand-950"
              >
                <AppSidebar onNavigate={() => setDrawerOpen(false)} />
              </SafeAreaView>
            </MotionView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close navigation"
              onPress={() => setDrawerOpen(false)}
              className="flex-1"
            />
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}
