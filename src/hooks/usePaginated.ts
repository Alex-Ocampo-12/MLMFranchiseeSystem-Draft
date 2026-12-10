import { useCallback, useContext, useEffect, useState } from "react";
import { usePageScroll } from "@/layout/PageScrollContext";
import { QueryStateContext } from "@/context/queryState";
import type { Query, QueryService } from "@/types/domain";
import { useMockData } from "./useMockData";
export function usePaginated<T>(
  key: string,
  fetchFunction: QueryService<T>,
  defaults?: Partial<Query>,
) {
  const cache = useContext(QueryStateContext);
  const { scrollToTop } = usePageScroll();
  const [query, setQuery] = useState<Query>(
    () =>
      cache.get(key)?.query ?? {
        search: "",
        filters: {},
        sortBy: "name",
        descending: false,
        page: 1,
        pageSize: 6,
        ...defaults,
      },
  );
  const [searchInput, setSearchInput] = useState(query.search);
  const [offset, setOffset] = useState(() => cache.get(key)?.offset ?? 0);
  const [refreshKey, setRefreshKey] = useState(0);
  const { revision } = useMockData();
  const [result, setResult] = useState<{
    query: Query;
    revision: number;
    refreshKey: number;
    items: T[];
    total: number;
    error: string | null;
  } | null>(null);
  const loading =
    !result ||
    result.query !== query ||
    result.revision !== revision ||
    result.refreshKey !== refreshKey;
  const saveOffset = (value: number) => {
    setOffset(value);
    cache.set(key, { query, offset: value });
  };
  const changeQuery = useCallback(
    (patch: Partial<Query>) => {
      scrollToTop();
      setOffset(0);
      setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));
    },
    [scrollToTop],
  );
  useEffect(() => {
    cache.set(key, { query, offset });
  }, [cache, key, query, offset]);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== query.search) changeQuery({ search: searchInput });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, query.search, changeQuery]);
  useEffect(() => {
    const controller = new AbortController();
    fetchFunction(query, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(
          1,
          Math.ceil(response.total / query.pageSize),
        );
        if (query.page > lastPage) {
          setQuery((prev) => ({ ...prev, page: lastPage }));
          return;
        }
        setResult({ query, revision, refreshKey, ...response, error: null });
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setResult({
            query,
            revision,
            refreshKey,
            items: [],
            total: 0,
            error:
              reason instanceof Error
                ? reason.message
                : "Unable to load records.",
          });
      });
    return () => controller.abort();
  }, [query, fetchFunction, revision, refreshKey]);
  const total = result?.total ?? 0;
  return {
    query,
    items: result?.items ?? [],
    total,
    loading,
    error: loading ? null : (result?.error ?? null),
    searchInput,
    setSearchInput,
    changeQuery,
    saveOffset,
    initialOffset: offset,
    refresh: () => setRefreshKey((k) => k + 1),
    setFilter: (name: string, value: string) =>
      changeQuery({ filters: { ...query.filters, [name]: value } }),
    clearFilters: () => {
      setSearchInput("");
      changeQuery({ search: "", filters: {} });
    },
    sort: (sortBy: string) =>
      changeQuery({
        sortBy,
        descending: query.sortBy === sortBy ? !query.descending : false,
      }),
    pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}
