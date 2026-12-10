import { View } from "react-native";
import type { CollectionProps } from "./PaginatedTable";
import { CollectionToolbar } from "./CollectionToolbar";
import { Pagination } from "./Pagination";
import { CollectionSkeleton } from "@/components/skeleton/Skeleton";
import { EmptyState, ErrorState } from "@/components/feedback/States";
export function PaginatedList<T extends { id: string }>({
  model,
  columns,
  filters,
  renderItem,
  header,
}: CollectionProps<T>) {
  return (
    <View>
      {header}
      <View className="overflow-hidden rounded-lg border border-line bg-white">
        <CollectionToolbar
          {...model}
          filters={filters}
          sortOptions={columns
            .filter((column) => column.sortable)
            .map((column) => ({ label: column.title, value: column.key }))}
        />
        {model.loading ? (
          <CollectionSkeleton />
        ) : model.error ? (
          <ErrorState message={model.error} onRetry={model.refresh} />
        ) : model.items.length ? (
          model.items.map((item) => (
            <View key={item.id} className="border-b border-line p-4">
              {renderItem(item)}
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
