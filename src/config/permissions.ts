import { AuthAccess } from "@/enums";
import { allMenus, authorizeMenus, type NavItem } from "./authorizeMenus";

const actionLabels: Record<string, string> = {
  view: "View module",
  create: "Create records",
  edit: "Update records",
  approve: "Approve requests",
  export: "Export records",
  manage: "Manage access",
};
export const permissionGroups = allMenus().map((menu) => ({
  title: menu.label,
  path: menu.path,
  icon: menu.icon,
  view: menu.access,
  items: Object.values(AuthAccess)
    .filter((key) => key.split(".")[0] === menu.access.split(".")[0])
    .map((key) => ({ key, label: actionLabels[key.split(".")[1]] ?? key })),
}));
const prerequisites = new Map<AuthAccess, AuthAccess[]>();
function collect(items: NavItem[], parents: AuthAccess[] = []) {
  for (const item of items) {
    for (const key of Object.values(AuthAccess).filter(
      (key) => key.split(".")[0] === item.access.split(".")[0],
    )) {
      prerequisites.set(key, [
        ...parents,
        ...(key === item.access ? [] : [item.access]),
      ]);
    }
    if (item.children) collect(item.children, [...parents, item.access]);
  }
}
collect(authorizeMenus);
export function normalizeAccess(value: AuthAccess[]) {
  const result = new Set(value);
  for (const key of value)
    for (const needed of prerequisites.get(key) ?? []) result.add(needed);
  return Object.values(AuthAccess).filter((key) => result.has(key));
}
export function toggleAccess(
  value: AuthAccess[],
  key: AuthAccess,
  enabled: boolean,
) {
  if (enabled) return normalizeAccess([...value, key]);
  return value.filter(
    (item) => item !== key && !(prerequisites.get(item) ?? []).includes(key),
  );
}
