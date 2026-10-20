import { useState } from "react";
import { Pencil, UserRoundSearch } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Modal } from "@/components/modal/Modal";
import { RecordForm, type FormField } from "@/components/form/RecordForm";
import { Button } from "@/components/form/Button";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { AuthAccess, ProspectSource, ProspectStage } from "@/enums";
import { prospectService } from "@/services";
import type { Prospect } from "@/types/domain";
import { DEMO_TODAY } from "@/config/demo";
import { formatDate, formatEnum } from "@/utils/format";
export type ProspectModalMode = "view" | "add" | "edit";
interface Props {
  isOpen: boolean;
  onClose: () => void;
  record?: Prospect;
  mode: ProspectModalMode;
}
export function ProspectsModal({ isOpen, ...props }: Props) {
  return isOpen ? (
    <ProspectContent key={props.record?.id ?? "new"} {...props} />
  ) : null;
}
function ProspectContent({
  onClose,
  record,
  mode: initialMode,
}: Omit<Props, "isOpen">) {
  const [mode, setMode] = useState(initialMode),
    { can } = useAuth();
  const fields: FormField[] = [
    { name: "name", label: "Applicant name", required: true },
    { name: "email", label: "Email address", type: "email", required: true },
    { name: "phone", label: "Contact number", required: true },
    { name: "city", label: "Proposed city", required: true },
    {
      name: "source",
      label: "Inquiry source",
      required: true,
      options: Object.values(ProspectSource).map((value) => ({
        value,
        label: formatEnum(value),
      })),
    },
    {
      name: "stage",
      label: "Application stage",
      required: true,
      options: Object.values(ProspectStage).map((value) => ({
        value,
        label: formatEnum(value),
      })),
    },
    {
      name: "nextFollowUpOn",
      label: "Next follow-up",
      type: "date",
      required: true,
    },
    { name: "notes", label: "Notes", type: "textarea" },
  ];
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={
        mode === "view"
          ? (record?.name ?? "Prospect details")
          : mode === "edit"
            ? "Update prospect"
            : "Add prospect"
      }
      subtitle="Applicant details, follow-ups and application stage"
      icon={UserRoundSearch}
    >
      {mode === "view" && record ? (
        <View className="gap-4">
          <StatusBadge status={record.stage} />
          {[
            ["Email", record.email],
            ["Phone", record.phone],
            ["Proposed location", record.city],
            ["Source", formatEnum(record.source)],
            ["Next follow-up", formatDate(record.nextFollowUpOn)],
            ["Notes", record.notes || "No notes yet."],
          ].map(([label, value]) => (
            <View key={label} className="gap-1 border-b border-line pb-3">
              <Text className="font-secondary text-xs text-muted">{label}</Text>
              <Text selectable className="text-sm leading-6 text-ink">
                {value}
              </Text>
            </View>
          ))}
          {can(AuthAccess.ProspectsEdit) ? (
            <View className="flex-row justify-end">
              <Button icon={Pencil} onPress={() => setMode("edit")}>
                Update prospect
              </Button>
            </View>
          ) : null}
        </View>
      ) : (
        <RecordForm
          key={mode}
          initialValues={
            record
              ? {
                name: record.name,
                email: record.email,
                phone: record.phone,
                city: record.city,
                stage: record.stage,
                source: record.source,
                nextFollowUpOn: record.nextFollowUpOn,
                notes: record.notes,
              }
              : {
                name: "",
                email: "",
                phone: "",
                city: "",
                stage: ProspectStage.Inquiry,
                source: ProspectSource.Website,
                nextFollowUpOn: DEMO_TODAY,
                notes: "",
              }
          }
          fields={fields}
          onCancel={onClose}
          onSave={async (values) => {
            if (
              !can(
                record ? AuthAccess.ProspectsEdit : AuthAccess.ProspectsCreate,
              )
            )
              throw new Error("This action is unavailable for your role.");
            await prospectService.save({
              id: record?.id,
              name: values.name,
              email: values.email,
              phone: values.phone,
              city: values.city,
              source: values.source as ProspectSource,
              stage: values.stage as ProspectStage,
              nextFollowUpOn: values.nextFollowUpOn,
              notes: values.notes,
            });
            onClose();
          }}
        />
      )}
    </Modal>
  );
}
