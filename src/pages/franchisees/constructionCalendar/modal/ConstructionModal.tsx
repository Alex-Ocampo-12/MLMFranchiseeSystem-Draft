import { useState } from "react";
import { CalendarDays, Pencil } from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { Modal } from "@/components/modal/Modal";
import { RecordForm, type FormField } from "@/components/form/RecordForm";
import { Button } from "@/components/form/Button";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { useWorkspaceData } from "@/hooks/useWorkspaceData";
import { useAuth } from "@/context/AuthContext";
import { AuthAccess, ConstructionStatus } from "@/enums";
import { constructionService } from "@/services";
import type { ConstructionEvent } from "@/types/domain";
import { formatDate, formatEnum, shiftDate } from "@/utils/format";
interface Props {
  isOpen: boolean;
  onClose: () => void;
  record?: ConstructionEvent;
  mode: "view" | "add" | "edit";
  selectedDay: string;
}
export function ConstructionModal({ isOpen, ...props }: Props) {
  return isOpen ? (
    <ConstructionContent key={props.record?.id ?? "new"} {...props} />
  ) : null;
}
function ConstructionContent({
  onClose,
  record,
  mode: initialMode,
  selectedDay,
}: Omit<Props, "isOpen">) {
  const [mode, setMode] = useState(initialMode),
    workspace = useWorkspaceData(),
    { can } = useAuth();
  const fields: FormField[] = [
    { name: "title", label: "Event title", required: true },
    {
      name: "franchiseeId",
      label: "Franchise owner",
      required: true,
      options: workspace.franchisees.map((owner) => ({
        value: owner.id,
        label: owner.name,
      })),
      resets: ["branchId"],
    },
    {
      name: "branchId",
      label: "Branch",
      required: true,
      options: (values) =>
        workspace.branches
          .filter((branch) => branch.franchiseeId === values.franchiseeId)
          .map((branch) => ({ value: branch.id, label: branch.name })),
    },
    { name: "startDate", label: "Start date", type: "date", required: true },
    {
      name: "endDate",
      label: "End date (inclusive)",
      type: "date",
      required: true,
    },
    {
      name: "status",
      label: "Status",
      options: Object.values(ConstructionStatus).map((value) => ({
        value,
        label: formatEnum(value),
      })),
      required: true,
    },
    { name: "progress", label: "Progress (%)", type: "number", required: true },
    { name: "contractor", label: "Contractor / team", required: true },
    { name: "notes", label: "Notes", type: "textarea" },
  ];
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={
        mode === "view"
          ? (record?.title ?? "Construction event")
          : mode === "edit"
            ? "Update construction event"
            : "Add construction event"
      }
      subtitle="Build schedule, team and progress"
      icon={CalendarDays}
    >
      {mode === "view" && record ? (
        <View className="gap-4">
          <StatusBadge status={record.status} />
          {[
            [
              "Owner",
              workspace.franchisees.find(
                (owner) => owner.id === record.franchiseeId,
              )?.name ?? "Unknown owner",
            ],
            [
              "Dates",
              formatDate(record.startDate) + " – " + formatDate(record.endDate),
            ],
            ["Progress", record.progress + "%"],
            ["Team", record.contractor],
            ["Notes", record.notes || "No notes yet."],
          ].map(([label, value]) => (
            <View key={label} className="gap-1 border-b border-line pb-3">
              <Text className="font-secondary text-xs text-muted">{label}</Text>
              <Text className="text-sm leading-6 text-ink">{value}</Text>
            </View>
          ))}
          {can(AuthAccess.ConstructionEdit) ? (
            <Button icon={Pencil} onPress={() => setMode("edit")}>
              Update event
            </Button>
          ) : null}
        </View>
      ) : (
        <RecordForm
          key={mode}
          fields={fields}
          initialValues={
            record
              ? {
                title: record.title,
                franchiseeId: record.franchiseeId,
                branchId: record.branchId,
                startDate: record.startDate,
                endDate: record.endDate,
                status: record.status,
                progress: String(record.progress),
                contractor: record.contractor,
                notes: record.notes,
              }
              : {
                title: "",
                franchiseeId: "",
                branchId: "",
                startDate: selectedDay,
                endDate: shiftDate(selectedDay, 21),
                status: ConstructionStatus.Upcoming,
                progress: "0",
                contractor: "",
                notes: "",
              }
          }
          onCancel={onClose}
          validate={(values) =>
            values.endDate < values.startDate
              ? "End date must be on or after the start date."
              : Number(values.progress) < 0 || Number(values.progress) > 100
                ? "Progress must be between 0 and 100."
                : values.status === ConstructionStatus.Completed &&
                  Number(values.progress) !== 100
                  ? "Completed construction must have 100% progress."
                  : values.status === ConstructionStatus.Upcoming &&
                    Number(values.progress) !== 0
                    ? "Upcoming construction must have 0% progress."
                    : null
          }
          onSave={async (values) => {
            if (
              !can(
                record
                  ? AuthAccess.ConstructionEdit
                  : AuthAccess.ConstructionCreate,
              )
            )
              throw new Error("This action is unavailable for your role.");
            await constructionService.save({
              id: record?.id,
              title: values.title,
              franchiseeId: values.franchiseeId,
              branchId: values.branchId,
              startDate: values.startDate,
              endDate: values.endDate,
              status: values.status as ConstructionStatus,
              progress: Number(values.progress),
              contractor: values.contractor,
              notes: values.notes,
            });
            onClose();
          }}
        />
      )}
    </Modal>
  );
}
