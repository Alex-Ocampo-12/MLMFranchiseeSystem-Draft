import type { PageResult, Query } from "@/types/domain";
export function paginate<T extends object>(
  items: T[],
  query: Query,
  searchText: (row: T) => string,
): PageResult<T> {
  const needle = query.search.trim().toLowerCase();
  const matching = items.filter(
    (row) =>
      (!needle || searchText(row).toLowerCase().includes(needle)) &&
      Object.entries(query.filters).every(
        ([key, value]) => !value || String(row[key as keyof T]) === value,
      ),
  );
  const sorted = [...matching].sort((a, b) => {
    const left = a[query.sortBy as keyof T],
      right = b[query.sortBy as keyof T];
    const result =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left ?? "").localeCompare(String(right ?? ""), "en", {
          numeric: true,
        });
    return result * (query.descending ? -1 : 1);
  });
  return {
    items: sorted.slice(
      (query.page - 1) * query.pageSize,
      query.page * query.pageSize,
    ),
    total: sorted.length,
  };
}
