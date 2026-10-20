import { UserRound } from "lucide-react-native";
import { Modal } from "@/components/modal/Modal";
import { RecordForm } from "@/components/form/RecordForm";
import { useMockData } from "@/hooks/useMockData";
import { useAuth } from "@/context/AuthContext";
import { userService } from "@/services";
import { AuthAccess } from "@/enums";
import type { ManagedUser } from "@/types/domain";
export function UsersModal({
  isOpen,
  onClose,
  record,
}: {
  isOpen: boolean;
  onClose: () => void;
  record?: ManagedUser;
}) {
  const data = useMockData(),
    { can } = useAuth();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={record ? "Update user" : "Add user"}
      subtitle="Account details and role assignments"
      icon={UserRound}
    >
      <RecordForm
        key={record?.id ?? "new"}
        initialValues={{
          name: record?.name ?? "",
          email: record?.email ?? "",
          roleId: record?.roleId ?? "staff",
          active: record?.active === false ? "false" : "true",
        }}
        fields={[
          { name: "name", label: "Full name", required: true },
          {
            name: "email",
            label: "Email address",
            type: "email",
            required: true,
          },
          {
            name: "roleId",
            label: "Role",
            required: true,
            options: data.roles
              .filter(
                (role) =>
                  can(AuthAccess.UserAccessEdit) ||
                  role.id === (record?.roleId ?? "staff"),
              )
              .map((role) => ({
                value: role.id,
                label: role.name,
              })),
          },
          {
            name: "active",
            label: "Status",
            required: true,
            options: [
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ],
          },
        ]}
        onCancel={onClose}
        onSave={async (values) => {
          if (!can(record ? AuthAccess.UsersEdit : AuthAccess.UsersCreate))
            throw new Error("This action is unavailable for your role.");
          if (
            values.roleId !== (record?.roleId ?? "staff") &&
            !can(AuthAccess.UserAccessEdit)
          )
            throw new Error(
              "Managing role assignments requires user access permission.",
            );
          await userService.save({
            id: record?.id,
            name: values.name,
            email: values.email,
            roleId: values.roleId,
            active: values.active === "true",
          });
          onClose();
        }}
      />
    </Modal>
  );
}
