import type {
  ConstructionEvent,
  Franchisee,
  FranchiseeRecord,
  Prospect,
  QueryService,
  ManagedUser,
} from "@/types/domain";
import type { AuthAccess } from "@/enums";
// An absent ID means create; the data adapter owns ID generation.
export type SaveInput<T extends { id: string }> = Omit<T, "id"> & {
  id?: string;
};
export interface FranchiseeService {
  list: QueryService<FranchiseeRecord>;
  get: (id: string, signal?: AbortSignal) => Promise<FranchiseeRecord | null>;
  save: (input: SaveInput<Franchisee>) => Promise<void>;
}
export interface ProspectService {
  list: QueryService<Prospect>;
  save: (input: SaveInput<Prospect>) => Promise<void>;
}
export interface ConstructionService {
  list: QueryService<ConstructionEvent>;
  calendar: (
    start: string,
    end: string,
    status: string,
    signal?: AbortSignal,
  ) => Promise<ConstructionEvent[]>;
  save: (input: SaveInput<ConstructionEvent>) => Promise<void>;
}
// Future Supabase adapters implement these interfaces and map database casing/nulls here.

export interface UsersService {
  list: QueryService<ManagedUser>;
  save: (input: {
    id?: string;
    name: string;
    email: string;
    roleId: string;
    active: boolean;
  }) => Promise<void>;
  saveAccess: (
    id: string,
    access: AuthAccess[],
    mode: "role" | "custom",
  ) => Promise<void>;
  saveRole: (id: string, access: AuthAccess[]) => Promise<void>;
}
