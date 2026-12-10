import { useState } from "react";
import { ShieldCheck, Save } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Modal } from "@/components/modal/Modal";
import { PermissionSelector } from "@/components/authorization/PermissionSelector";
import { Button } from "@/components/form/Button";
import { useAuth } from "@/context/AuthContext";
import { useMockData } from "@/hooks/useMockData";
import { userService } from "@/services";
import { AuthAccess } from "@/enums";
import type { ManagedUser } from "@/types/domain";
export function UserAccessModal({
  isOpen,
  onClose,
  record,
}: {
  isOpen: boolean;
  onClose: () => void;
  record?: ManagedUser;
}) {
  return isOpen && record ? (
    <AccessEditor key={record.id} record={record} onClose={onClose} />
  ) : null;
}
function AccessEditor({
  record,
  onClose,
}: {
  record: ManagedUser;
  onClose: () => void;
}) {
  const { can } = useAuth(),
    data = useMockData();
  const [access, setAccess] = useState(record.access),
    [mode, setMode] = useState(record.accessMode),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const editable = can(AuthAccess.UserAccessEdit),
    role = data.roles.find((role) => role.id === record.roleId);
  const save = async () => {
    if (!editable || busy) return;
    setBusy(true);
    setError("");
    try {
      await userService.saveAccess(record.id, access, mode);
      onClose();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to save permissions.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="User access"
      subtitle={record.name + " · " + record.role}
      icon={ShieldCheck}
      size="lg"
      busy={busy}
    >
      <View className="mb-5 flex-row flex-wrap gap-2">
        <Button
          variant={mode === "role" ? "primary" : "outline"}
          disabled={!editable || busy}
          onPress={() => {
            setMode("role");
            setAccess(role?.access ?? []);
          }}
        >
          Follow role settings
        </Button>
        <Button
          variant={mode === "custom" ? "primary" : "outline"}
          disabled={!editable || busy}
          onPress={() => setMode("custom")}
        >
          Custom access
        </Button>
      </View>
      <PermissionSelector
        value={access}
        onChange={setAccess}
        disabled={!editable || busy || mode === "role"}
      />
      <Text className="mt-4 text-xs leading-5 text-muted">
        {mode === "role"
          ? "This user follows their role. Changes to the role apply automatically."
          : "Custom access applies only to this user."}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" className="mt-3 text-sm text-error">
          {error}
        </Text>
      ) : null}
      <View className="mt-5 flex-row flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Button variant="outline" disabled={busy} onPress={onClose}>
          Cancel
        </Button>
        {editable ? (
          <Button icon={Save} loading={busy} onPress={save}>
            Save access
          </Button>
        ) : null}
      </View>
    </Modal>
  );
}
