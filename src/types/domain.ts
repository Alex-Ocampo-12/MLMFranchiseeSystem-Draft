import type {
  AuthAccess,
  ConstructionStatus,
  FranchiseeStatus,
  ProspectSource,
  ProspectStage,
} from "@/enums";
export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: string;
  access: AuthAccess[];
}
export interface ManagedUser extends DemoUser {
  roleId: string;
  accessMode: "role" | "custom";
  active: boolean;
}
export interface RoleDefinition {
  id: string;
  name: string;
  access: AuthAccess[];
}
export interface Franchisee {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  province: string;
  status: FranchiseeStatus;
  startedOn: string;
  contractEndsOn: string;
  lastOrderOn: string | null;
  outstandingBalance: number;
}
export interface Branch {
  id: string;
  franchiseeId: string;
  name: string;
  city: string;
  province: string;
  status: FranchiseeStatus;
  openedOn: string;
}
export interface FranchiseeRecord extends Franchisee {
  branches: Branch[];
}
export interface Prospect {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  source: ProspectSource;
  stage: ProspectStage;
  nextFollowUpOn: string;
  notes: string;
}
export interface ConstructionEvent {
  id: string;
  franchiseeId: string;
  branchId: string;
  title: string;
  startDate: string;
  endDate: string;
  status: ConstructionStatus;
  progress: number;
  contractor: string;
  notes: string;
}
export interface MockDatabase {
  users: ManagedUser[];
  roles: RoleDefinition[];
  franchisees: Franchisee[];
  branches: Branch[];
  prospects: Prospect[];
  construction: ConstructionEvent[];
}
export interface Query {
  search: string;
  page: number;
  pageSize: number;
  sortBy: string;
  descending: boolean;
  filters: Record<string, string>;
}
export interface PageResult<T> {
  items: T[];
  total: number;
}
export type QueryService<T> = (
  query: Query,
  signal?: AbortSignal,
) => Promise<PageResult<T>>;
export type Option<T extends string = string> = {
  value: T;
  label: string;
  disabled?: boolean;
};
