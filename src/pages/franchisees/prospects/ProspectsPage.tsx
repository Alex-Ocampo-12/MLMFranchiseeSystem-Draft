import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react-native";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { AuthAccess, ProspectSource, ProspectStage } from "@/enums";
import { useAuth } from "@/context/AuthContext";
import { usePaginated } from "@/hooks/usePaginated";
import { useModal } from "@/hooks/useModal";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { prospectService } from "@/services";
import type { Prospect } from "@/types/domain";
import { DEMO_TODAY } from "@/config/demo";
import { formatEnum, formatDate } from "@/utils/format";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { Chip } from "@/components/chip/Chip";
import { IconButton } from "@/components/form/IconButton";
import { SearchableSelect } from "@/components/form/SearchableSelect";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { PaginatedTable, type Column } from "@/components/table/PaginatedTable";
import { PaginatedList } from "@/components/table/PaginatedList";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
import { ProspectsModal, type ProspectModalMode } from "./modal/ProspectsModal";
const stageOptions = Object.values(ProspectStage).map((value) => ({
  value,
  label: formatEnum(value),
}));
const sourceOptions = Object.values(ProspectSource).map((value) => ({
  value,
  label: formatEnum(value),
}));
export function ProspectsPage() {
  const model = usePaginated("prospects", prospectService.list),
    modal = useModal(),
    { isWide } = useResponsiveLayout(),
    { can } = useAuth(),
    { prospects } = useWorkspaceData();
  const [selected, setSelected] = useState<Prospect>(),
    [mode, setMode] = useState<ProspectModalMode>("view");
  const open = (mode: ProspectModalMode, row?: Prospect) => {
    setSelected(row);
    setMode(mode);
    modal.openModal();
  };
  const actions = (row: Prospect) => (
    <View className="flex-row gap-2">
      <IconButton
        tooltipTitle={"View " + row.name}
        icon={Eye}
        color="green"
        onPress={() => open("view", row)}
      />
      {can(AuthAccess.ProspectsEdit) ? (
        <IconButton
          tooltipTitle={"Update " + row.name}
          icon={Pencil}
          onPress={() => open("edit", row)}
        />
      ) : null}
    </View>
  );
  const columns: Column<Prospect>[] = [
    {
      key: "name",
      title: "Applicant",
      sortable: true,
      render: (row) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"View " + row.name}
          onPress={() => open("view", row)}
          className="min-h-11 justify-center rounded-lg hover:bg-brand-50 web:focus-visible:ring-2 web:focus-visible:ring-brand-600"
        >
          <Text className="text-sm font-medium text-ink">{row.name}</Text>
          <Text className="mt-1 text-xs text-muted">{row.city}</Text>
        </Pressable>
      ),
    },
    {
      key: "source",
      title: "Source",
      sortable: true,
      width: 100,
      render: (row) => (
        <Text className="text-xs text-muted">{formatEnum(row.source)}</Text>
      ),
    },
    {
      key: "stage",
      title: "Stage",
      sortable: true,
      render: (row) => <StatusBadge status={row.stage} />,
    },
    {
      key: "nextFollowUpOn",
      title: "Follow-up",
      sortable: true,
      width: 110,
      render: (row) => (
        <Text
          className={
            "text-xs " +
            (row.nextFollowUpOn < DEMO_TODAY
              ? "font-medium text-secondary-700"
              : "text-muted")
          }
        >
          {formatDate(row.nextFollowUpOn)}
        </Text>
      ),
    },
    { key: "action", title: "Actions", width: 110, render: actions },
  ];
  const filters = (
    <>
      <SearchableSelect
        label="Stage"
        options={[{ value: "", label: "All stages" }, ...stageOptions]}
        value={model.query.filters.stage ?? ""}
        onChange={(value) => model.setFilter("stage", value)}
      />
      <SearchableSelect
        label="Source"
        options={[{ value: "", label: "All sources" }, ...sourceOptions]}
        value={model.query.filters.source ?? ""}
        onChange={(value) => model.setFilter("source", value)}
      />
    </>
  );
  const Collection = isWide
    ? PaginatedTable<Prospect>
    : PaginatedList<Prospect>;
  const header = (
    <>
      <PageBreadcrumb
        pageTitle="Prospects"
        subtitle="Track applications, follow-ups and the next branch opening."
        sideComponents={
          can(AuthAccess.ProspectsCreate) ? (
            <Button icon={Plus} onPress={() => open("add")}>
              Add prospect
            </Button>
          ) : null
        }
      />
      <View className="mb-5 flex-row flex-wrap gap-2">
        {stageOptions.map((option) => (
          <Chip
            key={option.value}
            label={
              option.label +
              " (" +
              prospects.filter((p) => p.stage === option.value).length +
              ")"
            }
            color={
              model.query.filters.stage === option.value ? "primary" : "default"
            }
            variant={
              model.query.filters.stage === option.value ? "filled" : "outlined"
            }
            selected={model.query.filters.stage === option.value}
            onPress={() =>
              model.setFilter(
                "stage",
                model.query.filters.stage === option.value ? "" : option.value,
              )
            }
          />
        ))}
      </View>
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"View " + row.name}
              onPress={() => open("view", row)}
              className="gap-3"
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-sm font-medium text-ink">
                  {row.name}
                </Text>
                <StatusBadge status={row.stage} />
              </View>
              <Text className="text-xs text-muted">
                {row.city} · {formatEnum(row.source)}
              </Text>
              <Text className="text-xs text-muted">
                Follow-up {formatDate(row.nextFollowUpOn)}
              </Text>
            </Pressable>
            {actions(row)}
          </View>
        )}
      />
      <ProspectsModal
        key={modal.key}
        isOpen={modal.isOpen}
        onClose={modal.closeModal}
        record={selected}
        mode={mode}
      />
    </ScreenContainer>
  );
}
