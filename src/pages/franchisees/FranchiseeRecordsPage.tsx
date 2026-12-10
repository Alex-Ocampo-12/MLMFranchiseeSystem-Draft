import { router } from "expo-router";
import { Plus, ArrowUpRight } from "lucide-react-native";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { AuthAccess, FranchiseeStatus } from "@/enums";
import { useAuth } from "@/context/AuthContext";
import { usePaginated } from "@/hooks/usePaginated";
import { useModal } from "@/hooks/useModal";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { franchiseeService } from "@/services/index";
import type { FranchiseeRecord } from "@/types/domain";
import { formatEnum, formatDate, initials } from "@/utils/format";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { SearchableSelect } from "@/components/form/SearchableSelect";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { PaginatedTable, type Column } from "@/components/table/PaginatedTable";
import { PaginatedList } from "@/components/table/PaginatedList";
import { Icon } from "@/components/Icon";
import { FranchiseeModal } from "./modal/FranchiseeModal";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
export function FranchiseeRecordsPage() {
  const model = usePaginated("franchisees", franchiseeService.list),
    modal = useModal(),
    { isWide } = useResponsiveLayout(),
    { can } = useAuth(),
    data = useWorkspaceData();
  const open = (row: FranchiseeRecord) =>
    router.push({ pathname: "/franchisees/[id]", params: { id: row.id } });
  const identity = (row: FranchiseeRecord) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={"View " + row.name}
      onPress={() => open(row)}
      className="web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-h-11 flex-row items-center gap-3"
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-brand-50">
        <Text className="text-xs font-bold text-brand-700">
          {initials(row.name)}
        </Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-sm font-semibold text-ink">{row.name}</Text>
        <Text className="mt-1 text-xs text-muted" numberOfLines={1}>
          {row.email}
        </Text>
      </View>
    </Pressable>
  );
  const columns: Column<FranchiseeRecord>[] = [
    { key: "name", title: "Franchise owner", sortable: true, render: identity },
    {
      key: "city",
      title: "Location",
      sortable: true,
      render: (row) => (
        <>
          <Text className="text-xs font-medium text-ink">{row.city}</Text>
          <Text className="mt-1 text-xs text-muted">
            {row.branches.length}{" "}
            {row.branches.length === 1 ? "branch" : "branches"}
          </Text>
        </>
      ),
    },
    {
      key: "status",
      title: "Status",
      sortable: true,
      width: 110,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "startedOn",
      title: "Started",
      sortable: true,
      width: 105,
      render: (row) => (
        <Text className="text-xs text-muted">{formatDate(row.startedOn)}</Text>
      ),
    },
    {
      key: "action",
      title: "",
      width: 65,
      render: (row) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Open profile for " + row.name}
          onPress={() => open(row)}
          className="web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-h-11 min-w-11 items-center justify-center rounded-lg bg-brand-50"
        >
          <Icon icon={ArrowUpRight} size={18} tone="brand-700" />
        </Pressable>
      ),
    },
  ];
  const filters = (
    <>
      <SearchableSelect
        label="Status"
        value={model.query.filters.status ?? ""}
        onChange={(value) => model.setFilter("status", value)}
        options={[
          { value: "", label: "All statuses" },
          ...Object.values(FranchiseeStatus).map((value) => ({
            value,
            label: formatEnum(value),
          })),
        ]}
      />
      <SearchableSelect
        label="Location"
        value={model.query.filters.city ?? ""}
        onChange={(value) => model.setFilter("city", value)}
        options={[
          { value: "", label: "All cities" },
          ...Array.from(new Set(data.franchisees.map((row) => row.city)))
            .sort()
            .map((value) => ({ value, label: value })),
        ]}
      />
    </>
  );
  const Collection = isWide
    ? PaginatedTable<FranchiseeRecord>
    : PaginatedList<FranchiseeRecord>;
  const header = (
    <>
      <PageBreadcrumb
        subtitle={
          data.franchisees.length +
          " franchise owners · " +
          data.branches.length +
          " branches"
        }
        sideComponents={
          can(AuthAccess.FranchiseesCreate) ? (
            <Button icon={Plus} onPress={modal.openModal}>
              Add profile
            </Button>
          ) : null
        }
      />
    </>
  );
  return (
    <ScreenContainer>
      <Collection
        header={header}
        model={model}
        columns={columns}
        filters={filters}
        renderItem={(row) => (
          <View className="gap-3">
            {identity(row)}
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-xs text-muted">
                {row.city} · {row.branches.length} branches
              </Text>
              <StatusBadge status={row.status} />
            </View>
          </View>
        )}
      />
      <FranchiseeModal
        key={modal.key}
        isOpen={modal.isOpen}
        onClose={modal.closeModal}
      />
    </ScreenContainer>
  );
}
