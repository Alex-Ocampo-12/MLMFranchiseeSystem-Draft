import { AuthAccess } from "@/enums";
import { normalizeAccess } from "@/config/permissions";
import type { ManagedUser, RoleDefinition } from "@/types/domain";
export function createAdminFixtures(): {
  users: ManagedUser[];
  roles: RoleDefinition[];
} {
  const roles: RoleDefinition[] = [
    {
      id: "owner",
      name: "System administrator",
      access: Object.values(AuthAccess),
    },
    {
      id: "manager",
      name: "Manager",
      access: normalizeAccess(
        Object.values(AuthAccess).filter(
          (key) =>
            !["administration", "users", "userAccess"].includes(
              key.split(".")[0],
            ),
        ),
      ),
    },
    {
      id: "staff",
      name: "Staff",
      access: normalizeAccess([
        AuthAccess.DashboardView,
        AuthAccess.FranchiseesView,
        AuthAccess.InventoryView,
        AuthAccess.StockCheckView,
        AuthAccess.StockCheckCreate,
        AuthAccess.MovementReportView,
      ]),
    },
  ];
  const users: ManagedUser[] = [
    {
      id: "demo-admin",
      name: "Joyce Tadiosa",
      email: "joyce@mlm.demo",
      roleId: "owner",
      role: roles[0].name,
      access: [...roles[0].access],
      accessMode: "role",
      active: true,
    },
    {
      id: "user-manager",
      name: "Mark Fajardo",
      email: "mark@mlm.demo",
      roleId: "manager",
      role: roles[1].name,
      access: [...roles[1].access],
      accessMode: "role",
      active: true,
    },
    {
      id: "user-staff",
      name: "Sarah Lim",
      email: "sarah@mlm.demo",
      roleId: "staff",
      role: roles[2].name,
      access: [...roles[2].access],
      accessMode: "role",
      active: true,
    },
  ];
  return { users, roles };
}
