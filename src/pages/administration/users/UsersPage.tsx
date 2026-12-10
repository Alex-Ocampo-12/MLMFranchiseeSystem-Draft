import { useState } from "react";
import { Plus, Pencil, ShieldCheck } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { AuthAccess } from "@/enums";
import { useAuth } from "@/context/AuthContext";
import { usePaginated } from "@/hooks/usePaginated";
import { useModal } from "@/hooks/useModal";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { userService } from "@/services";
import type { ManagedUser } from "@/types/domain";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { IconButton } from "@/components/form/IconButton";
import { SearchableSelect } from "@/components/form/SearchableSelect";
import { PaginatedTable, type Column } from "@/components/table/PaginatedTable";
import { PaginatedList } from "@/components/table/PaginatedList";
import { UsersNavigation } from "./UsersNavigation";
import { UsersModal } from "./modal/UsersModal";
import { UserAccessModal } from "./modal/UserAccessModal";
import { useMockData } from "@/hooks/useMockData";
export function UsersPage() {
  const model = usePaginated("users", userService.list),
    edit = useModal(),
    access = useModal();
  const { can } = useAuth(),
    { isWide } = useResponsiveLayout(),
    data = useMockData();
  const [selected, setSelected] = useState<ManagedUser>();
  const actions = (row: ManagedUser) => (
    <View className="flex-row gap-2">
      {can(AuthAccess.UsersEdit) ? (
        <IconButton
          tooltipTitle={"Update " + row.name}
          icon={Pencil}
          color="blue"
          onPress={() => {
            setSelected(row);
            edit.openModal();
          }}
        />
      ) : null}
      {can(AuthAccess.UserAccessEdit) ? (
        <IconButton
          tooltipTitle={"Manage access for " + row.name}
          icon={ShieldCheck}
          color="green"
          onPress={() => {
            setSelected(row);
            access.openModal();
          }}
        />
      ) : null}
    </View>
  );
  const columns: Column<ManagedUser>[] = [
    {
      key: "name",
      title: "User",
      sortable: true,
      render: (row) => (
        <View>
          <Text className="text-sm font-medium text-ink">{row.name}</Text>
          <Text className="mt-1 text-xs text-muted">{row.email}</Text>
        </View>
      ),
    },
    {
      key: "role",
      title: "Role",
      sortable: true,
      render: (row) => (
        <View>
          <Text className="text-sm text-ink">{row.role}</Text>
          <Text className="mt-1 text-xs text-muted">
            {row.accessMode === "role" ? "Role permissions" : "Custom access"}
          </Text>
        </View>
      ),
    },
    {
      key: "active",
      title: "Status",
      sortable: true,
      width: 90,
      render: (row) => (
        <Text
          className={
            "text-xs font-medium " +
            (row.active ? "text-brand-700" : "text-error")
          }
        >
          {row.active ? "Active" : "Inactive"}
        </Text>
      ),
    },
    { key: "actions", title: "Actions", width: 110, render: actions },
  ];
  const filters = (
    <SearchableSelect
      label="Role"
      value={model.query.filters.roleId ?? ""}
      options={[
        { value: "", label: "All roles" },
        ...data.roles.map((role) => ({ value: role.id, label: role.name })),
      ]}
      onChange={(value) => model.setFilter("roleId", value)}
    />
  );
  const Collection = isWide
    ? PaginatedTable<ManagedUser>
    : PaginatedList<ManagedUser>;
  const header = (
    <>
      <PageBreadcrumb
        pageTitle="Users"
        subtitle="Manage user accounts, roles and individual access."
        sideComponents={
          can(AuthAccess.UsersCreate) ? (
            <Button
              icon={Plus}
              onPress={() => {
                setSelected(undefined);
                edit.openModal();
              }}
            >
              Add user
            </Button>
          ) : null
        }
      />
      <UsersNavigation />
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
            <View>
              <Text className="text-sm font-semibold text-ink">{row.name}</Text>
              <Text className="mt-1 text-xs text-muted">{row.email}</Text>
            </View>
            <Text className="text-xs text-muted">
              {row.role} · {row.active ? "Active" : "Inactive"}
            </Text>
            {actions(row)}
          </View>
        )}
      />
      <UsersModal
        key={edit.key + String(selected?.id)}
        isOpen={edit.isOpen}
        onClose={edit.closeModal}
        record={selected}
      />
      <UserAccessModal
        isOpen={access.isOpen}
        onClose={access.closeModal}
        record={selected}
      />
    </ScreenContainer>
  );
}
