import type { DimensionValue } from "react-native";
import { useMemo } from "react";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import type { ConstructionEvent } from "@/types/domain";
import { ConstructionStatus } from "@/enums";
import { useResponsiveLayout } from "@/hooks/useResponsiveLayout";
import { dateKey, formatDate, parseDateOnly } from "@/utils/format";
import { DEMO_TODAY } from "@/config/demo";
import { StatusBadge } from "@/components/badge/StatusBadge";
import { EmptyState } from "@/components/feedback/States";
interface CalendarProps {
  events: ConstructionEvent[];
  month: string;
  selectedDay: string;
  onSelectDay: (value: string) => void;
  onEventPress: (event: ConstructionEvent) => void;
  view: "month" | "agenda";
}
export function DynamicCalendar({
  events,
  month,
  selectedDay,
  onSelectDay,
  onEventPress,
  view,
}: CalendarProps) {
  const { isWide } = useResponsiveLayout();
  const days = useMemo(() => {
    const first = parseDateOnly(month)!;
    first.setDate(1);
    first.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(first);
      date.setDate(first.getDate() + i);
      return dateKey(date);
    });
  }, [month]);
  const dayEvents = (day: string) =>
    events.filter((event) => event.startDate <= day && event.endDate >= day);
  const visible = view === "agenda" ? events : dayEvents(selectedDay);
  return (
    <View className="gap-5">
      {view === "month" ? (
        <View className="overflow-hidden rounded-lg border border-line bg-white">
          <View className="flex-row bg-canvas">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <View
                key={day}
                style={{ width: (100 / 7 + "%") as DimensionValue }}
                className="items-center py-3"
              >
                <Text className="text-xs font-semibold uppercase text-muted">
                  {day}
                </Text>
              </View>
            ))}
          </View>
          <View className="flex-row flex-wrap">
            {days.map((day) => {
              const matching = dayEvents(day),
                selected = day === selectedDay;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={
                    formatDate(day) +
                    ", " +
                    matching.length +
                    " construction events"
                  }
                  accessibilityState={{ selected }}
                  onPress={() => onSelectDay(day)}
                  style={{ width: (100 / 7 + "%") as DimensionValue }}
                  className={
                    "web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 border-r border-t border-line p-1 sm:p-2 " +
                    (isWide ? "min-h-[110px] " : "min-h-[58px] ") +
                    (selected
                      ? "bg-brand-50"
                      : day.slice(0, 7) !== month.slice(0, 7)
                        ? "bg-canvas"
                        : "bg-white")
                  }
                >
                  <View
                    className={
                      "mb-1 h-7 w-7 items-center justify-center rounded-lg " +
                      (day === DEMO_TODAY ? "bg-brand-700" : "")
                    }
                  >
                    <Text
                      className={
                        "text-xs font-semibold " +
                        (day === DEMO_TODAY
                          ? "text-white"
                          : day.slice(0, 7) === month.slice(0, 7)
                            ? "text-ink"
                            : "text-muted")
                      }
                    >
                      {Number(day.slice(-2))}
                    </Text>
                  </View>
                  {isWide ? (
                    matching.slice(0, 2).map((event) => (
                      <View
                        key={event.id}
                        className={
                          "mb-1 rounded-lg px-1 py-1 " +
                          (event.status === ConstructionStatus.Ongoing
                            ? "bg-brand-100"
                            : event.status === ConstructionStatus.Completed
                              ? "bg-slate-100"
                              : "bg-secondary-100")
                        }
                      >
                        <Text
                          numberOfLines={1}
                          className="text-xs font-medium text-ink"
                        >
                          {event.title}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <View className="flex-row flex-wrap gap-1">
                      {matching.slice(0, 3).map((event) => (
                        <View
                          key={event.id}
                          className={
                            "h-1.5 w-1.5 rounded-lg " +
                            (event.status === ConstructionStatus.Ongoing
                              ? "bg-brand-500"
                              : event.status === ConstructionStatus.Completed
                                ? "bg-slate-400"
                                : "bg-secondary-400")
                          }
                        />
                      ))}
                    </View>
                  )}
                  {isWide && matching.length > 2 ? (
                    <Text className="text-xs text-muted">
                      +{matching.length - 2} more
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <View>
        <Text
          accessibilityRole="header"
          className="mb-3 text-base font-bold text-ink"
        >
          {view === "month"
            ? formatDate(selectedDay)
            : "This month’s construction"}
        </Text>
        {visible.length ? (
          visible.map((event) => (
            <Pressable
              key={event.id}
              accessibilityRole="button"
              accessibilityLabel={"View " + event.title}
              onPress={() => onEventPress(event)}
              className="web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 mb-3 gap-3 rounded-lg border border-line bg-white p-4"
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-sm font-semibold text-ink">
                  {event.title}
                </Text>
                <StatusBadge status={event.status} />
              </View>
              <Text className="text-xs text-muted">
                {formatDate(event.startDate)} – {formatDate(event.endDate)}
              </Text>
              <View className="flex-row items-center gap-3">
                <View className="h-1.5 flex-1 overflow-hidden rounded-lg bg-brand-50">
                  <View
                    className="h-full rounded-lg bg-brand-500"
                    style={{ width: (event.progress + "%") as DimensionValue }}
                  />
                </View>
                <Text className="text-xs font-semibold text-brand-700">
                  {event.progress}%
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <View className="rounded-lg border border-line bg-white">
            <EmptyState
              title="No construction scheduled"
              description="Choose another date or adjust the status filter."
            />
          </View>
        )}
      </View>
    </View>
  );
}
