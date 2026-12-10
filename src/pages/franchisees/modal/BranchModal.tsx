import { Store } from "lucide-react-native";
import { Modal } from "@/components/modal/Modal";
import { RecordForm } from "@/components/form/RecordForm";
import { useAuth } from "@/context/AuthContext";
import { branchService } from "@/services";
import { AuthAccess, FranchiseeStatus } from "@/enums";
import type { Branch, Franchisee } from "@/types/domain";
import { DEMO_TODAY } from "@/config/demo";
import { formatEnum } from "@/utils/format";
export function BranchModal({
  isOpen,
  onClose,
  owner,
  record,
}: {
  isOpen: boolean;
  onClose: () => void;
  owner: Franchisee;
  record?: Branch;
}) {
  const { can } = useAuth();
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={record ? "Update branch" : "Add branch"}
      subtitle={owner.name}
      icon={Store}
    >
      <RecordForm
        initialValues={{
          name: record?.name ?? "",
          city: record?.city ?? owner.city,
          province: record?.province ?? owner.province,
          status: record?.status ?? FranchiseeStatus.Active,
          openedOn: record?.openedOn ?? DEMO_TODAY,
        }}
        fields={[
          { name: "name", label: "Branch name", required: true },
          { name: "city", label: "City / municipality", required: true },
          { name: "province", label: "Province", required: true },
          {
            name: "status",
            label: "Status",
            options: Object.values(FranchiseeStatus).map((value) => ({
              value,
              label: formatEnum(value),
            })),
            required: true,
          },
          {
            name: "openedOn",
            label: "Opening date",
            type: "date",
            required: true,
          },
        ]}
        onCancel={onClose}
        onSave={async (values) => {
          if (!can(AuthAccess.FranchiseesEdit))
            throw new Error("This action is unavailable for your role.");
          await branchService.save({
            id: record?.id,
            franchiseeId: owner.id,
            name: values.name,
            city: values.city,
            province: values.province,
            openedOn: values.openedOn,
            status: values.status as FranchiseeStatus,
          });
          onClose();
        }}
      />
    </Modal>
  );
}
