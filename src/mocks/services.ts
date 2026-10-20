import { MockScenario } from "@/enums";
import type { Branch } from "@/types/domain";
import { mockDb, mockRequest } from "@/mocks/mockDb";
import { paginate } from "@/utils/collection";
import { createId } from "@/utils/id";
import type {
  ConstructionService,
  FranchiseeService,
  ProspectService,
  SaveInput,
} from "@/services/contracts";
const upsert = <T extends { id: string }>(items: T[], input: T) =>
  items.some((i) => i.id === input.id)
    ? items.map((i) => (i.id === input.id ? input : i))
    : [...items, input];
export const franchiseeService: FranchiseeService = {
  async list(query, signal) {
    await mockRequest(signal);
    const db = mockDb.read();
    const records = db.franchisees.map((owner) => ({
      ...owner,
      branches: db.branches.filter(
        (branch) => branch.franchiseeId === owner.id,
      ),
    }));
    return paginate(
      mockDb.scenario() === MockScenario.Empty ? [] : records,
      query,
      (row) =>
        [
          row.name,
          row.email,
          row.city,
          ...row.branches.map((b) => b.name),
        ].join(" "),
    );
  },
  async get(id, signal) {
    await mockRequest(signal);
    const db = mockDb.read();
    const owner = db.franchisees.find((row) => row.id === id);
    return owner
      ? {
        ...owner,
        branches: db.branches.filter((branch) => branch.franchiseeId === id),
      }
      : null;
  },
  async save(input) {
    await mockRequest();
    mockDb.update((db) => ({
      ...db,
      franchisees: upsert(db.franchisees, {
        ...input,
        id: input.id ?? createId("owner"),
      }),
    }));
  },
};
export const prospectService: ProspectService = {
  async list(query, signal) {
    await mockRequest(signal);
    return paginate(
      mockDb.scenario() === MockScenario.Empty ? [] : mockDb.read().prospects,
      query,
      (row) => [row.name, row.email, row.city].join(" "),
    );
  },
  async save(input) {
    await mockRequest();
    mockDb.update((db) => ({
      ...db,
      prospects: upsert(db.prospects, {
        ...input,
        id: input.id ?? createId("prospect"),
      }),
    }));
  },
};
export const constructionService: ConstructionService = {
  async calendar(start, end, status, signal) {
    await mockRequest(signal);
    return mockDb.scenario() === MockScenario.Empty
      ? []
      : mockDb
        .read()
        .construction.filter(
          (event) =>
            event.startDate <= end &&
            event.endDate >= start &&
            (!status || event.status === status),
        )
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
  },
  async list(query, signal) {
    await mockRequest(signal);
    return paginate(
      mockDb.scenario() === MockScenario.Empty
        ? []
        : mockDb.read().construction,
      query,
      (row) => [row.title, row.contractor].join(" "),
    );
  },
  async save(input) {
    await mockRequest();
    if (
      !mockDb
        .read()
        .branches.some(
          (branch) =>
            branch.id === input.branchId &&
            branch.franchiseeId === input.franchiseeId,
        )
    )
      throw new Error("Choose a branch belonging to the selected owner.");
    mockDb.update((db) => ({
      ...db,
      construction: upsert(db.construction, {
        ...input,
        id: input.id ?? createId("build"),
      }),
    }));
  },
};
export const branchService = {
  async save(input: SaveInput<Branch>) {
    await mockRequest();
    if (
      !mockDb
        .read()
        .franchisees.some((owner) => owner.id === input.franchiseeId)
    )
      throw new Error("Franchise owner not found.");
    mockDb.update((db) => ({
      ...db,
      branches: upsert(db.branches, {
        ...input,
        id: input.id ?? createId("branch"),
      }),
    }));
  },
};
export const workspaceService = {
  async get(signal?: AbortSignal) {
    await mockRequest(signal);
    return mockDb.scenario() === MockScenario.Empty
      ? { franchisees: [], branches: [], prospects: [], construction: [] }
      : mockDb.read();
  },
};
