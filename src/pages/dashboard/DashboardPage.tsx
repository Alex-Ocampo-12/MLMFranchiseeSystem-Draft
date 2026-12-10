import type { DimensionValue } from "react-native";
import { useCallback } from "react";
import { Link, router } from "expo-router";
import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock3,
  Store,
  Users,
  UserSearch,
} from "lucide-react-native";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { workspaceService } from "@/services/index";
import { useResource } from "@/hooks/useResource";
import { useAuth } from "@/context/AuthContext";
import { ConstructionStatus, FranchiseeStatus, ProspectStage } from "@/enums";
import { DEMO_TODAY } from "@/config/demo";
import { formatDate, formatEnum, daysBetween, initials } from "@/utils/format";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Card } from "@/components/card/Card";
import { CardCount } from "@/components/card/CardCount";
import { CardContainer } from "@/components/card/CardContainer";
import { SectionHeader } from "@/components/form/SectionHeader";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { Button } from "@/components/form/Button";
import { Icon } from "@/components/Icon";
import { ErrorState, EmptyState } from "@/components/feedback/States";
import { CollectionSkeleton } from "@/components/skeleton/Skeleton";
export function DashboardPage() {
  const resource = useResource(
    useCallback((signal) => workspaceService.get(signal), []),
  ),
    { user } = useAuth(),
    data = resource.data;
  const renewals =
    data?.franchisees
      .filter((owner) => daysBetween(DEMO_TODAY, owner.contractEndsOn) <= 60)
      .sort((a, b) => a.contractEndsOn.localeCompare(b.contractEndsOn)) ?? [];
  const followUps =
    data?.prospects
      .filter((prospect) => prospect.nextFollowUpOn <= DEMO_TODAY)
      .slice(0, 4) ?? [];
  const openings =
    data?.construction
      .filter((event) => event.status === ConstructionStatus.Ongoing)
      .sort((a, b) => a.endDate.localeCompare(b.endDate))
      .slice(0, 3) ?? [];
  return (
    <ScreenContainer>
      <PageBreadcrumb
        pageTitle="Dashboard"
        hideBackButton
        subtitle={
          "Welcome back, " +
          (user?.name.split(" ")[0] ?? "partner") +
          ". Review franchise operations and pending work."
        }
        sideComponents={
          <View className="rounded-lg border border-line bg-white px-4 py-3">
            <Text className="text-xs font-semibold text-ink">
              {formatDate(DEMO_TODAY)}
            </Text>
          </View>
        }
      />
      {resource.loading ? (
        <CollectionSkeleton />
      ) : resource.error ? (
        <ErrorState message={resource.error} onRetry={resource.refresh} />
      ) : !data || !data.franchisees.length ? (
        <EmptyState
          title="Your network starts here"
          description="Add a franchisee to begin."
        />
      ) : (
        <>
          <CardContainer>
            <CardCount
              title="Franchise owners"
              count={data.franchisees.length}
              icon={Users}
              description="Partners across our network"
              onPress={() => router.push("/franchisees")}
            />
            <CardCount
              title="Active branches"
              count={
                data.branches.filter(
                  (b) => b.status === FranchiseeStatus.Active,
                ).length
              }
              icon={Store}
              description={data.branches.length + " branches in total"}
              onPress={() => router.push("/franchisees")}
            />
            <CardCount
              title="Prospect pipeline"
              count={data.prospects.length}
              icon={UserSearch}
              description="Applicants in progress"
              onPress={() => router.push("/franchisees/prospects")}
            />
            <CardCount
              title="Ongoing construction"
              count={
                data.construction.filter(
                  (e) => e.status === ConstructionStatus.Ongoing,
                ).length
              }
              icon={Building2}
              description="Working toward opening day"
              onPress={() => router.push("/franchisees/construction-calendar")}
            />
          </CardContainer>
          <View className="mb-6 flex-row flex-wrap items-center justify-between gap-5 rounded-lg bg-brand-900 p-6">
            <View className="min-w-[200px] flex-1">
              <Text className="mb-2 text-xs font-bold uppercase tracking-[2px] text-secondary-300">
                Construction overview
              </Text>
              <Text className="text-xl font-bold text-white">
                Track upcoming branch openings.
              </Text>
              <Text className="mt-2 text-xs leading-6 text-brand-200">
                {openings.length} upcoming handovers in view. Check milestones,
                teams, and schedules.
              </Text>
            </View>
            <Button
              variant="outline"
              icon={ArrowUpRight}
              onPress={() => router.push("/franchisees/construction-calendar")}
            >
              View construction
            </Button>
          </View>
          <View className="mb-6 flex-row flex-wrap gap-4">
            <Card className="min-w-[270px] flex-1">
              <SectionHeader
                title="Prospect pipeline"
                description="Applications grouped by current stage."
                actions={
                  <Link
                    href="/franchisees/prospects"
                    className="py-3 text-xs font-semibold text-brand-700"
                  >
                    View all →
                  </Link>
                }
              />
              {Object.values(ProspectStage).map((stage) => {
                const count = data.prospects.filter(
                  (p) => p.stage === stage,
                ).length;
                return (
                  <View key={stage} className="mb-4 gap-2">
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-ink">
                        {formatEnum(stage)}
                      </Text>
                      <Text className="text-xs font-bold text-brand-700">
                        {count}
                      </Text>
                    </View>
                    <View className="h-2 overflow-hidden rounded-lg bg-brand-50">
                      <View
                        className="h-full rounded-lg bg-brand-400"
                        style={{
                          width: (data.prospects.length
                            ? (count / data.prospects.length) * 100 + "%"
                            : "0%") as DimensionValue,
                        }}
                      />
                    </View>
                  </View>
                );
              })}
            </Card>
            <Card className="min-w-[270px] flex-1">
              <SectionHeader
                title="Next openings"
                icon={CalendarDays}
                description="Ongoing projects, ordered by target completion."
              />
              {openings.map((event) => (
                <View
                  key={event.id}
                  className="gap-2 border-b border-line py-3"
                >
                  <Text className="text-sm font-semibold text-ink">
                    {event.title}
                  </Text>
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-muted">
                      Target {formatDate(event.endDate)}
                    </Text>
                    <Text className="text-xs font-semibold text-brand-700">
                      {event.progress}%
                    </Text>
                  </View>
                  <View className="h-1.5 overflow-hidden rounded-lg bg-brand-50">
                    <View
                      className="h-full bg-brand-500"
                      style={{
                        width: (event.progress + "%") as DimensionValue,
                      }}
                    />
                  </View>
                </View>
              ))}
              {!openings.length ? (
                <Text className="text-sm text-muted">
                  No ongoing construction.
                </Text>
              ) : null}
            </Card>
          </View>
          <View className="mb-6 flex-row flex-wrap gap-4">
            <Card className="min-w-[270px] flex-1">
              <SectionHeader
                title="Contract renewals"
                description="Ending within 60 days, including expired contracts."
              />
              {renewals.map((owner) => (
                <Pressable
                  key={owner.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/franchisees/[id]",
                      params: { id: owner.id },
                    })
                  }
                  className="web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 flex-row items-center justify-between gap-3 border-b border-line py-3"
                >
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-ink">
                      {owner.name}
                    </Text>
                    <Text className="mt-1 text-xs text-muted">
                      {formatDate(owner.contractEndsOn)}
                    </Text>
                  </View>
                  <Text className="text-xs font-semibold text-secondary-700">
                    {daysBetween(DEMO_TODAY, owner.contractEndsOn) < 0
                      ? "Expired"
                      : daysBetween(DEMO_TODAY, owner.contractEndsOn) +
                      " days left"}
                  </Text>
                  <Icon icon={ChevronRight} size={15} />
                </Pressable>
              ))}
              {!renewals.length ? (
                <Text className="text-sm text-muted">
                  No contracts due for renewal.
                </Text>
              ) : null}
            </Card>
            <Card className="min-w-[270px] flex-1">
              <SectionHeader
                title="Follow-ups to make"
                icon={Clock3}
                description="Applicants due for a conversation."
              />
              {followUps.map((prospect) => (
                <View
                  key={prospect.id}
                  className="flex-row items-center gap-3 border-b border-line py-3"
                >
                  <View className="h-9 w-9 items-center justify-center rounded-lg bg-secondary-50">
                    <Text className="text-xs font-bold text-secondary-800">
                      {initials(prospect.name)}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-ink">
                      {prospect.name}
                    </Text>
                    <Text className="mt-1 text-xs text-muted">
                      {formatDate(prospect.nextFollowUpOn)} · {prospect.city}
                    </Text>
                  </View>
                  <StatusBadge status={prospect.stage} />
                </View>
              ))}
              <View className="mt-3">
                <Button
                  variant="text"
                  onPress={() => router.push("/franchisees/prospects")}
                >
                  Open prospect pipeline
                </Button>
              </View>
            </Card>
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
