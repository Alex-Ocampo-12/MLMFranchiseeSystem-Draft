import { Chip, type ChipProps } from "@/components/chip/Chip";
import { formatEnum } from "@/utils/format";
const colors: Record<string, ChipProps["color"]> = {
  active: "success",
  completed: "success",
  at_risk: "warning",
  inactive: "error",
  ongoing: "info",
  upcoming: "secondary",
  inquiry: "default",
  survey: "info",
  approval: "warning",
  contract_signing: "secondary",
  construction: "success",
};
export function StatusBadge({ status }: { status: string }) {
  return (
    <Chip label={formatEnum(status)} color={colors[status] ?? "default"} />
  );
}
