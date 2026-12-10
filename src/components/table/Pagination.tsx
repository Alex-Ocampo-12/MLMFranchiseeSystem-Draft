import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Button } from "@/components/form/Button";
import type { Query } from "@/types/domain";
export function Pagination({
  query,
  total,
  pageCount,
  changeQuery,
  disabled,
}: {
  query: Query;
  total: number;
  pageCount: number;
  changeQuery: (patch: Partial<Query>) => void;
  disabled?: boolean;
}) {
  const start = total ? (query.page - 1) * query.pageSize + 1 : 0;
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      <View className="gap-2">
        <Text className="text-xs text-muted">
          {start}–{Math.min(query.page * query.pageSize, total)} of {total}{" "}
          records
        </Text>
        <View className="flex-row items-center gap-1">
          <Text className="mr-1 text-xs text-muted">Rows</Text>
          {[6, 12, 24].map((size) => (
            <Pressable
              key={size}
              accessibilityRole="button"
              accessibilityLabel={size + " rows per page"}
              accessibilityState={{ selected: size === query.pageSize }}
              disabled={disabled}
              onPress={() => changeQuery({ pageSize: size })}
              className={
                "web:transition-colors web:duration-150 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-brand-600 web:focus-visible:ring-inset hover:bg-brand-50 active:bg-brand-100 min-h-11 min-w-11 items-center justify-center rounded-lg " +
                (size === query.pageSize ? "bg-brand-50" : "")
              }
            >
              <Text
                className={
                  "text-xs " +
                  (size === query.pageSize
                    ? "font-bold text-brand-700"
                    : "text-muted")
                }
              >
                {size}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View className="flex-row items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={ChevronLeft}
          disabled={disabled || query.page <= 1}
          onPress={() => changeQuery({ page: query.page - 1 })}
        >
          Previous
        </Button>
        <Text className="text-xs text-muted">
          {query.page}/{pageCount}
        </Text>
        <Button
          size="sm"
          variant="outline"
          icon={ChevronRight}
          iconPosition="end"
          disabled={disabled || query.page >= pageCount}
          onPress={() => changeQuery({ page: query.page + 1 })}
        >
          Next
        </Button>
      </View>
    </View>
  );
}
