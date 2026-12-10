import { useState } from "react";
import { View } from "react-native";
import { Save } from "lucide-react-native";
import { Text } from "@/components/typography/Text";
import { useMockData } from "@/hooks/useMockData";
import { useAuth } from "@/context/AuthContext";
import { AuthAccess } from "@/enums";
import { userService } from "@/services";
import type { RoleDefinition } from "@/types/domain";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { SearchableSelect } from "@/components/form/SearchableSelect";
import { Button } from "@/components/form/Button";
import { Card } from "@/components/card/Card";
import { PermissionSelector } from "@/components/authorization/PermissionSelector";
import { UsersNavigation } from "./UsersNavigation";
export function AdminRoleSettingsPage() {
  const { roles, users } = useMockData(),
    [id, setId] = useState("staff");
  const role = roles.find((role) => role.id === id) ?? roles[0];
  return (
    <ScreenContainer>
      <PageBreadcrumb
        pageTitle="Admin Role Settings"
        subtitle="Define role permissions, then assign roles or custom access to users."
      />
      <UsersNavigation />
      <Card>
        <View className="mb-5 max-w-sm">
          <SearchableSelect
            label="Role"
            value={role.id}
            options={roles.map((role) => ({
              value: role.id,
              label: role.name,
            }))}
            onChange={setId}
          />
        </View>
        <RoleEditor
          key={role.id}
          role={role}
          count={
            users.filter(
              (user) => user.roleId === role.id && user.accessMode === "role",
            ).length
          }
        />
      </Card>
    </ScreenContainer>
  );
}
function RoleEditor({ role, count }: { role: RoleDefinition; count: number }) {
  const [access, setAccess] = useState(role.access),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const { can } = useAuth(),
    editable = can(AuthAccess.UserAccessEdit);
  const dirty =
    access.length !== role.access.length ||
    access.some((key) => !role.access.includes(key));
  const save = async () => {
    if (!editable || busy || !dirty) return;
    setBusy(true);
    setError("");
    try {
      await userService.saveRole(role.id, access);
      setSaved(true);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to save role settings.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <View>
      <Text className="mb-4 font-secondary text-xs leading-5 text-muted">
        {count} {count === 1 ? "user follows" : "users follow"} this role.
        Custom user permissions are managed separately.
      </Text>
      <PermissionSelector
        value={access}
        onChange={(value) => {
          setAccess(value);
          setSaved(false);
        }}
        disabled={!editable || busy}
      />
      {error ? (
        <Text accessibilityRole="alert" className="mt-4 text-sm text-error">
          {error}
        </Text>
      ) : null}
      {saved ? (
        <Text role="status" className="mt-4 text-sm text-brand-700">
          Role settings saved.
        </Text>
      ) : null}
      <View className="mt-5 flex-row flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button
          variant="outline"
          disabled={!dirty || busy}
          onPress={() => setAccess(role.access)}
        >
          Discard changes
        </Button>
        <Button
          icon={Save}
          loading={busy}
          disabled={!editable || !dirty}
          onPress={save}
        >
          Save role settings
        </Button>
      </View>
    </View>
  );
}
