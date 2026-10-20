import { mockDb, mockRequest } from "./mockDb";
import { MockScenario } from "@/enums";
import { normalizeAccess } from "@/config/permissions";
import { paginate } from "@/utils/collection";
import { createId } from "@/utils/id";
import type { UsersService } from "@/services/contracts";
export const userService: UsersService = {
  async list(query, signal) {
    await mockRequest(signal);
    return paginate(
      mockDb.scenario() === MockScenario.Empty ? [] : mockDb.read().users,
      query,
      (row) => [row.name, row.email, row.role].join(" "),
    );
  },
  async save(input) {
    await mockRequest();
    const db = mockDb.read(),
      role = db.roles.find((role) => role.id === input.roleId);
    if (!role) throw new Error("Choose a valid role.");
    if (
      db.users.some(
        (user) =>
          user.id !== input.id &&
          user.email.toLowerCase() === input.email.toLowerCase(),
      )
    )
      throw new Error("This email already belongs to another user.");
    const existing = db.users.find((user) => user.id === input.id);
    const keepCustom =
      existing?.roleId === role.id && existing.accessMode === "custom";
    const row = {
      ...input,
      id: input.id ?? createId("user"),
      role: role.name,
      access: keepCustom ? existing.access : [...role.access],
      accessMode: keepCustom ? ("custom" as const) : ("role" as const),
    };
    mockDb.update((db) => ({
      ...db,
      users: existing
        ? db.users.map((user) => (user.id === row.id ? row : user))
        : [...db.users, row],
    }));
  },
  async saveAccess(id, access, mode) {
    await mockRequest();
    const user = mockDb.read().users.find((user) => user.id === id);
    if (!user) throw new Error("This user is no longer available.");
    const role = mockDb.read().roles.find((role) => role.id === user.roleId)!;
    const next = mode === "role" ? [...role.access] : normalizeAccess(access);
    mockDb.update((db) => ({
      ...db,
      users: db.users.map((user) =>
        user.id === id ? { ...user, access: next, accessMode: mode } : user,
      ),
    }));
  },
  async saveRole(id, access) {
    await mockRequest();
    const next = normalizeAccess(access);
    mockDb.update((db) => ({
      ...db,
      roles: db.roles.map((role) =>
        role.id === id ? { ...role, access: next } : role,
      ),
      users: db.users.map((user) =>
        user.roleId === id && user.accessMode === "role"
          ? { ...user, access: [...next] }
          : user,
      ),
    }));
  },
};
