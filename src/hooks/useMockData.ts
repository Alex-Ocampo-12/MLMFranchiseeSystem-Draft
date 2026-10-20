import { useSyncExternalStore } from "react";
import { mockDb } from "@/mocks/mockDb";
export function useMockData() {
  const revision = useSyncExternalStore(
    mockDb.subscribe,
    mockDb.revision,
    () => 0,
  );
  return { ...mockDb.read(), revision, scenario: mockDb.scenario() };
}
