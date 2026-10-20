import { createContext } from "react";
import type { Query } from "@/types/domain";
export interface SavedQuery {
  query: Query;
  offset: number;
}
export const queryCache = new Map<string, SavedQuery>();
export const QueryStateContext = createContext(queryCache);
