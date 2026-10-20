import { useCallback, useState } from "react";
import { Link, useLocalSearchParams } from "expo-router";
import {
  CalendarDays,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Store,
  Users,
} from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { useResource } from "@/hooks/useResource";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
import { useModal } from "@/hooks/useModal";
import { useAuth } from "@/context/AuthContext";
import { franchiseeService } from "@/services/index";
import { AuthAccess } from "@/enums";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { BranchModal } from "./modal/BranchModal";
import { Card } from "@/components/card/Card";
import { SectionHeader } from "@/components/form/SectionHeader";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { EmptyState, ErrorState } from "@/components/feedback/States";
import { CollectionSkeleton } from "@/components/skeleton/Skeleton";
import { CardCount } from "@/components/card/CardCount";
import { CardContainer } from "@/components/card/CardContainer";
import { formatDate, formatPeso, initials, daysBetween } from "@/utils/format";
import { DEMO_TODAY } from "@/config/demo";
import { FranchiseeModal } from "./modal/FranchiseeModal";
export function FranchiseeDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const resource = useResource(
    useCallback((signal) => franchiseeService.get(id, signal), [id]),
  );
  const workspace = useWorkspaceData(),
    edit = useModal(),
    branchModal = useModal(),
    { can } = useAuth();
  const row = resource.data;
  const [branchEdit, setBranchEdit] = useState<string | null>(null);
  const branch = row?.branches.find((b) => b.id === branchEdit);
  const events = workspace.construction.filter(
    (event) => event.franchiseeId === id,
  );
  return (
    <ScreenContainer>
      <PageBreadcrumb
        pageTitle={row?.name ?? "Franchisee profile"}
        overrideCurrent={row?.name ?? "Profile"}
        subtitle="A complete view of the owner and their branches."
        sideComponents={
          row && can(AuthAccess.FranchiseesEdit) ? (
            <Button variant="outline" icon={Pencil} onPress={edit.openModal}>
              Edit profile
            </Button>
          ) : null
        }
      />
      {resource.loading ? (
        <CollectionSkeleton />
      ) : resource.error ? (
        <ErrorState message={resource.error} onRetry={resource.refresh} />
      ) : !row ? (
        <EmptyState
          title="Franchisee not found"
          description="This profile may have been reset or the address is incorrect."
        />
      ) : (
        <>
          <View className="mb-6 flex-row flex-wrap items-center gap-4 rounded-lg bg-brand-900 p-6">
            <View className="h-16 w-16 items-center justify-center rounded-lg bg-brand-700">
              <Text className="text-xl font-bold text-white">
                {initials(row.name)}
              </Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-xl font-bold text-white">{row.name}</Text>
              <Text selectable className="mt-2 text-sm text-brand-200">
                {row.city} · {row.province}
              </Text>
            </View>
            <StatusBadge status={row.status} />
          </View>
          <CardContainer>
            <CardCount
              icon={Store}
              title="Branches"
              count={row.branches.length}
              description="Linked to this owner"
            />
            <CardCount
              icon={CalendarDays}
              title="Contract renewal"
              count={
                daysBetween(DEMO_TODAY, row.contractEndsOn) >= 0
                  ? daysBetween(DEMO_TODAY, row.contractEndsOn) + " days"
                  : "Expired"
              }
              description={formatDate(row.contractEndsOn)}
            />
            <CardCount
              icon={Users}
              title="Last order"
              count={
                row.lastOrderOn
                  ? daysBetween(row.lastOrderOn, DEMO_TODAY) + " days ago"
                  : "No orders"
              }
              description="Ordering activity"
            />
          </CardContainer>
          <View className="mb-6 flex-row flex-wrap gap-4">
            <Card className="min-w-[250px] flex-1">
              <SectionHeader title="Owner information" icon={Mail} />
              {[
                ["Email", row.email],
                ["Contact", row.phone],
                ["Date started", formatDate(row.startedOn)],
                ["Outstanding balance", formatPeso(row.outstandingBalance)],
              ].map(([label, value]) => (
                <View key={label} className="gap-1 border-b border-line py-3">
                  <Text className="text-xs text-muted">{label}</Text>
                  <Text selectable className="text-sm font-medium text-ink">
                    {value}
                  </Text>
                </View>
              ))}
            </Card>
            <Card className="min-w-[250px] flex-1">
              <SectionHeader
                title="Branch directory"
                icon={MapPin}
                actions={
                  can(AuthAccess.FranchiseesEdit) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={Plus}
                      onPress={() => {
                        setBranchEdit(null);
                        branchModal.openModal();
                      }}
                    >
                      Add branch
                    </Button>
                  ) : null
                }
              />
              {row.branches.length ? (
                row.branches.map((b) => (
                  <View key={b.id} className="gap-2 border-b border-line py-3">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="flex-1 text-sm font-semibold text-ink">
                        {b.name}
                      </Text>
                      <StatusBadge status={b.status} />
                    </View>
                    <Text className="text-xs text-muted">
                      {b.city} · Opened {formatDate(b.openedOn)}
                    </Text>
                    {can(AuthAccess.FranchiseesEdit) ? (
                      <Button
                        size="sm"
                        variant="text"
                        onPress={() => {
                          setBranchEdit(b.id);
                          branchModal.openModal();
                        }}
                      >
                        Edit branch
                      </Button>
                    ) : null}
                  </View>
                ))
              ) : (
                <Text className="py-5 text-sm text-muted">
                  Add the first branch for this owner.
                </Text>
              )}
            </Card>
          </View>
          <Card className="mb-6">
            <SectionHeader
              title="Construction activity"
              icon={CalendarDays}
              actions={
                <Link
                  href="/franchisees/construction-calendar"
                  className="py-3 text-xs font-semibold text-brand-700"
                >
                  Open calendar →
                </Link>
              }
            />
            {events.length ? (
              events.map((event) => (
                <View
                  key={event.id}
                  className="gap-2 border-b border-line py-3"
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm font-semibold text-ink">
                      {event.title}
                    </Text>
                    <StatusBadge status={event.status} />
                  </View>
                  <Text className="text-xs text-muted">
                    {formatDate(event.startDate)} – {formatDate(event.endDate)}{" "}
                    · {event.progress}% complete
                  </Text>
                </View>
              ))
            ) : (
              <Text className="text-sm text-muted">
                No construction events linked to this owner.
              </Text>
            )}
          </Card>
          <FranchiseeModal
            key={edit.key}
            isOpen={edit.isOpen}
            onClose={edit.closeModal}
            record={row}
          />
          <BranchModal
            key={branchModal.key + String(branchEdit)}
            isOpen={branchModal.isOpen}
            onClose={branchModal.closeModal}
            owner={row}
            record={branch}
          />
        </>
      )}
    </ScreenContainer>
  );
}
