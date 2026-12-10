import { useCallback, useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  List,
} from "lucide-react-native";
import { View } from "react-native";
import { Text } from "@/components/typography/Text";
import { AuthAccess, ConstructionStatus } from "@/enums";
import { useAuth } from "@/context/AuthContext";
import { useResource } from "@/hooks/useResource";
import { useModal } from "@/hooks/useModal";
import { constructionService } from "@/services/index";
import type { ConstructionEvent } from "@/types/domain";
import { DEMO_TODAY } from "@/config/demo";
import { dateKey, formatEnum, parseDateOnly } from "@/utils/format";
import { ScreenContainer } from "@/layout/ScreenContainer";
import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { Button } from "@/components/form/Button";
import { DynamicCalendar } from "@/components/calendar/DynamicCalendar";
import { ConstructionModal } from "./modal/ConstructionModal";
import { CollectionSkeleton } from "@/components/skeleton/Skeleton";
import { ErrorState } from "@/components/feedback/States";
const statusOptions = Object.values(ConstructionStatus).map((value) => ({
  value,
  label: formatEnum(value),
}));
export function ConstructionCalendarPage() {
  const [month, setMonth] = useState(DEMO_TODAY.slice(0, 7) + "-01"),
    [selectedDay, setSelectedDay] = useState(DEMO_TODAY),
    [view, setView] = useState<"month" | "agenda">("month"),
    [status, setStatus] = useState("");
  const [selected, setSelected] = useState<ConstructionEvent | undefined>();
  const detail = useModal(),
    edit = useModal(),
    { can } = useAuth();
  const monthEnd = new Date(
    parseDateOnly(month)!.getFullYear(),
    parseDateOnly(month)!.getMonth() + 1,
    0,
    12,
  );
  const end = dateKey(monthEnd);
  const resource = useResource(
    useCallback(
      (signal) => constructionService.calendar(month, end, status, signal),
      [month, end, status],
    ),
  );
  const moveMonth = (by: number) => {
    const date = parseDateOnly(month)!;
    date.setMonth(date.getMonth() + by);
    const key = dateKey(date);
    setMonth(key);
    setSelectedDay(key);
  };
  return (
    <ScreenContainer>
      <PageBreadcrumb
        subtitle="Coordinate builds, renovations, and the next opening day."
        sideComponents={
          can(AuthAccess.ConstructionCreate) ? (
            <Button
              icon={Plus}
              onPress={() => {
                setSelected(undefined);
                edit.openModal();
              }}
            >
              Add event
            </Button>
          ) : null
        }
      />
      <View className="mb-5 flex-row flex-wrap gap-2">
        <Button
          size="sm"
          variant={!status ? "primary" : "outline"}
          onPress={() => setStatus("")}
        >
          All events
        </Button>
        {statusOptions.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={status === option.value ? "primary" : "outline"}
            onPress={() => setStatus(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </View>
      <View className="mb-5 flex-row flex-wrap items-center justify-between gap-3">
        <View className="flex-row items-center gap-2">
          <Button
            variant="outline"
            icon={ChevronLeft}
            onPress={() => moveMonth(-1)}
          >
            Prev
          </Button>
          <Text className="min-w-[130px] text-center text-base font-bold text-ink">
            {new Intl.DateTimeFormat("en-PH", {
              month: "long",
              year: "numeric",
            }).format(parseDateOnly(month)!)}
          </Text>
          <Button
            variant="outline"
            icon={ChevronRight}
            onPress={() => moveMonth(1)}
          >
            Next
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Button
            size="sm"
            variant="text"
            onPress={() => {
              setMonth(DEMO_TODAY.slice(0, 7) + "-01");
              setSelectedDay(DEMO_TODAY);
            }}
          >
            Today
          </Button>
          <Button
            size="sm"
            icon={CalendarDays}
            variant={view === "month" ? "primary" : "outline"}
            onPress={() => setView("month")}
          >
            Month
          </Button>
          <Button
            size="sm"
            icon={List}
            variant={view === "agenda" ? "primary" : "outline"}
            onPress={() => setView("agenda")}
          >
            Agenda
          </Button>
        </View>
      </View>
      <Text className="mb-4 text-xs text-muted">
        Date ranges include the end date.
      </Text>
      {resource.loading ? (
        <CollectionSkeleton />
      ) : resource.error ? (
        <ErrorState message={resource.error} onRetry={resource.refresh} />
      ) : (
        <DynamicCalendar
          events={resource.data ?? []}
          month={month}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          view={view}
          onEventPress={(event) => {
            setSelected(event);
            detail.openModal();
          }}
        />
      )}
      <ConstructionModal
        key={edit.key + ":" + detail.key + String(selected?.id)}
        isOpen={edit.isOpen || detail.isOpen}
        onClose={() => {
          edit.closeModal();
          detail.closeModal();
        }}
        record={selected}
        selectedDay={selectedDay}
        mode={edit.isOpen ? (selected ? "edit" : "add") : "view"}
      />
    </ScreenContainer>
  );
}
