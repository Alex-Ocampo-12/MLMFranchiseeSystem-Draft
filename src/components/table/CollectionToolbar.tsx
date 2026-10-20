import { useState, type ReactNode } from "react";
import { View } from "react-native";
import {
  ArrowDown,
  ArrowUp,
  Search,
  SlidersHorizontal,
} from "lucide-react-native";
import { Input } from "@/components/form/Input";
import { Button } from "@/components/form/Button";
import { SearchableSelect } from "@/components/form/SearchableSelect";
import { AnimatedCollapse } from "@/components/animation/AnimatedCollapse";
import type { Query, Option } from "@/types/domain";
export function CollectionToolbar({
  searchInput,
  setSearchInput,
  filters,
  query,
  changeQuery,
  sortOptions,
  clearFilters,
}: {
  searchInput: string;
  setSearchInput: (value: string) => void;
  filters?: ReactNode;
  query: Query;
  changeQuery: (patch: Partial<Query>) => void;
  sortOptions: Option[];
  clearFilters: () => void;
}) {
  const [open, setOpen] = useState(false);
  const count = Object.values(query.filters).filter(Boolean).length;
  const options = (
    <>
      <View className="flex-row flex-wrap gap-3">
        {filters}
        <SearchableSelect
          label="Sort by"
          options={sortOptions}
          value={query.sortBy}
          onChange={(sortBy) => changeQuery({ sortBy })}
        />
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2">
        <Button
          size="sm"
          variant="text"
          icon={query.descending ? ArrowDown : ArrowUp}
          onPress={() => changeQuery({ descending: !query.descending })}
        >
          {query.descending ? "Descending" : "Ascending"}
        </Button>
        <Button size="sm" variant="text" onPress={clearFilters}>
          Clear filters
        </Button>
      </View>
    </>
  );
  return (
    <View className="border-b border-line p-4">
      <View className="flex-row items-center gap-2">
        <Input
          className="flex-1"
          accessibilityLabel="Search records"
          icon={Search}
          placeholder="Search records..."
          value={searchInput}
          onChangeText={setSearchInput}
        />
        <Button
          variant="outline"
          icon={SlidersHorizontal}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
        >
          {"Filters" + (count ? " (" + count + ")" : "")}
        </Button>
      </View>
      <AnimatedCollapse open={open}>
        <View className="mt-4">{options}</View>
      </AnimatedCollapse>
    </View>
  );
}
