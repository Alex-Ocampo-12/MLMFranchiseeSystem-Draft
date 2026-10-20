import { Link, router, usePathname, type Href } from "expo-router";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import type { ReactNode } from "react";
import { routeTrail } from "@/config/authorizeMenus";
import { Button } from "@/components/form/Button";
import { Icon } from "@/components/Icon";
import { PageMeta } from "./PageMeta";
export function PageBreadcrumb({
  pageTitle,
  subtitle,
  sideComponents,
  overrideCurrent,
  hideBackButton,
}: {
  pageTitle?: string;
  subtitle?: string;
  sideComponents?: ReactNode;
  overrideCurrent?: string;
  hideBackButton?: boolean;
}) {
  const pathname = usePathname(),
    trail = routeTrail(pathname);
  const title = pageTitle ?? trail[trail.length - 1]?.label ?? "Workspace";
  const crumbs = [
    ...trail.map((item) => ({ label: item.label, path: item.path })),
    ...(overrideCurrent ? [{ label: overrideCurrent, path: pathname }] : []),
  ];
  const parent =
    crumbs.length > 1 ? crumbs[crumbs.length - 2].path : "/dashboard";
  return (
    <View className="mb-6 gap-4">
      <PageMeta title={title} />
      <View className="flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <View className="min-w-0 flex-row items-start gap-2 sm:flex-1">
          {!hideBackButton ? (
            <Button
              variant="text"
              icon={ChevronLeft}
              iconPosition="icon-only"
              accessibilityLabel="Go back"
              onPress={() =>
                router.canGoBack()
                  ? router.back()
                  : router.replace(parent as Href)
              }
            ></Button>
          ) : null}
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              className="text-xl font-semibold leading-7 text-brand-500 sm:text-2xl"
            >
              {title}
            </Text>
            {subtitle ? (
              <Text className="mt-2 text-sm leading-6 text-muted">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {sideComponents ? (
          <View className="flex-row flex-wrap gap-2">{sideComponents}</View>
        ) : null}
      </View>
      <View
        role="navigation"
        aria-label="Breadcrumb"
        className="flex-row flex-wrap items-center gap-2"
      >
        <Link
          href="/dashboard"
          className="text-xs text-muted hover:text-brand-700 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600"
        >
          Workspace
        </Link>
        {crumbs.map((crumb, i) => (
          <View key={crumb.path + i} className="flex-row items-center gap-2">
            <Icon icon={ChevronRight} size={12} />
            {i < crumbs.length - 1 ? (
              <Link
                href={crumb.path as Href}
                className="text-xs text-muted hover:text-brand-700 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600"
              >
                {crumb.label}
              </Link>
            ) : (
              <Text className="text-xs font-medium text-brand-700">
                {crumb.label}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
