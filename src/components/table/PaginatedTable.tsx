import type { ReactNode } from "react";
import { View } from "react-native";
import { Pressable } from "@/components/interaction/Pressable";
import { Text } from "@/components/typography/Text";
import type { usePaginated } from "@/hooks/usePaginated";
import type { Option } from "@/types/domain";
import { CollectionToolbar } from "./CollectionToolbar";
import { Pagination } from "./Pagination";
import { EmptyState, ErrorState } from "@/components/feedback/States";
import { CollectionSkeleton } from "@/components/skeleton/Skeleton";
export interface Column<T> {
  key: string;
  title: string;
  width?: number;
  render: (item: T) => ReactNode;
  sortable?: boolean;
}
export interface CollectionProps<T> {
  header?: ReactNode;
  model: ReturnType<typeof usePaginated<T>>;
  columns: Column<T>[];
  filters?: ReactNode;
  renderItem: (item: T) => ReactNode;
}
export function PaginatedTable<T extends { id: string }>({
  model,
  columns,
  filters,
  header,
}: CollectionProps<T>) {
  const sortOptions: Option[] = columns
    .filter((column) => column.sortable)
    .map((column) => ({ label: column.title, value: column.key }));
  return (
    <View>
      {header}
      <View className="overflow-hidden rounded-lg border border-line bg-white">
        <CollectionToolbar
          {...model}
          filters={filters}
          sortOptions={sortOptions}
        />
        <View className="flex-row border-b border-line bg-canvas px-5">
          {columns.map((column) => (
            <Pressable
              key={column.key}
              disabled={!column.sortable}
              onPress={() => model.sort(column.key)}
              accessibilityRole={column.sortable ? "button" : undefined}
              className="min-h-12 justify-center rounded-lg pr-3 hover:bg-brand-50 active:bg-brand-100 web:focus-visible:outline-none web:focus-visible:ring-2 web:focus-visible:ring-inset web:focus-visible:ring-brand-600"
              style={column.width ? { width: column.width } : { flex: 1 }}
            >
              <Text className="text-xs font-bold uppercase tracking-wider text-muted">
                {column.title}
                {column.sortable && model.query.sortBy === column.key
                  ? model.query.descending
                    ? " ↓"
                    : " ↑"
                  : ""}
              </Text>
            </Pressable>
          ))}
        </View>
        {model.loading ? (
          <CollectionSkeleton />
        ) : model.error ? (
          <ErrorState message={model.error} onRetry={model.refresh} />
        ) : model.items.length ? (
          model.items.map((item, index) => (
            <View
              key={item.id}
              className={
                "min-h-[80px] flex-row items-center border-b border-line px-5 py-4 " +
                (index % 2 ? "bg-canvas" : "bg-white")
              }
            >
              {columns.map((column) => (
                <View
                  key={column.key}
                  className="justify-center pr-3"
                  style={column.width ? { width: column.width } : { flex: 1 }}
                >
                  {column.render(item)}
                </View>
              ))}
            </View>
          ))
        ) : (
          <EmptyState onReset={model.clearFilters} />
        )}
        <Pagination {...model} disabled={model.loading} />
      </View>
    </View>
  );
}
