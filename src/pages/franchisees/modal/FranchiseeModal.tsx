import { AuthAccess, FranchiseeStatus } from "@/enums";
import { UserRound } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import type { Franchisee } from "@/types/domain";
import { Modal } from "@/components/modal/Modal";
import { RecordForm, type FormField } from "@/components/form/RecordForm";
import { franchiseeService } from "@/services/index";
import { DEMO_TODAY } from "@/config/demo";
import { formatEnum, shiftDate } from "@/utils/format";
const fields: FormField[] = [
  { name: "name", label: "Full name", required: true },
  { name: "email", label: "Email address", type: "email", required: true },
  { name: "phone", label: "Contact number", required: true },
  { name: "city", label: "City / municipality", required: true },
  { name: "province", label: "Province", required: true },
  {
    name: "status",
    label: "Status",
    required: true,
    options: Object.values(FranchiseeStatus).map((value) => ({
      value,
      label: formatEnum(value),
    })),
  },
  { name: "startedOn", label: "Date started", type: "date", required: true },
  {
    name: "contractEndsOn",
    label: "Contract end",
    type: "date",
    required: true,
  },
];
export function FranchiseeModal({
  isOpen,
  onClose,
  record,
}: {
  isOpen: boolean;
  onClose: () => void;
  record?: Franchisee;
}) {
  const { can } = useAuth();
  if (!can(record ? AuthAccess.FranchiseesEdit : AuthAccess.FranchiseesCreate))
    return null;
  const initial = record
    ? {
      name: record.name,
      email: record.email,
      phone: record.phone,
      city: record.city,
      province: record.province,
      status: record.status,
      startedOn: record.startedOn,
      contractEndsOn: record.contractEndsOn,
    }
    : {
      name: "",
      email: "",
      phone: "",
      city: "",
      province: "",
      status: FranchiseeStatus.Active,
      startedOn: DEMO_TODAY,
      contractEndsOn: shiftDate(DEMO_TODAY, 365),
    };
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={record ? "Edit franchisee profile" : "Add franchisee profile"}
      subtitle="Owner details"
      icon={UserRound}
    >
      <RecordForm
        initialValues={initial}
        fields={fields}
        onCancel={onClose}
        validate={(values) =>
          values.contractEndsOn < values.startedOn
            ? "Contract end must be on or after the start date."
            : null
        }
        onSave={async (values) => {
          await franchiseeService.save({
            id: record?.id,
            name: values.name,
            email: values.email,
            phone: values.phone,
            city: values.city,
            province: values.province,
            startedOn: values.startedOn,
            contractEndsOn: values.contractEndsOn,
            status: values.status as FranchiseeStatus,
            lastOrderOn: record?.lastOrderOn ?? null,
            outstandingBalance: record?.outstandingBalance ?? 0,
          });
          onClose();
        }}
      />
    </Modal>
  );
}
