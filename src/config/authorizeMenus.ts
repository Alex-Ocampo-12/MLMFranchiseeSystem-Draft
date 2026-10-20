import {
  Banknote,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileText,
  Globe,
  LayoutDashboard,
  Package,
  Receipt,
  Shield,
  ShoppingCart,
  Users,
  UserSearch,
  type LucideIcon,
} from "lucide-react-native";
import { AuthAccess } from "@/enums";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  access: AuthAccess;
  badgeKey?: "prospects" | "construction";
  placeholder?: boolean;
  hidden?: boolean;
  children?: NavItem[];
}
export const authorizeMenus: NavItem[] = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
    access: AuthAccess.DashboardView,
  },
  {
    label: "Franchisee Records",
    path: "/franchisees",
    icon: Users,
    access: AuthAccess.FranchiseesView,
    children: [
      {
        label: "Prospects",
        path: "/franchisees/prospects",
        icon: UserSearch,
        access: AuthAccess.ProspectsView,
        badgeKey: "prospects",
      },
      {
        label: "Construction Calendar",
        path: "/franchisees/construction-calendar",
        icon: CalendarDays,
        access: AuthAccess.ConstructionView,
        badgeKey: "construction",
      },
    ],
  },
  {
    label: "Invoice & Royalty Fee",
    path: "/billing",
    icon: Banknote,
    access: AuthAccess.BillingView,
    placeholder: true,
    children: [
      {
        label: "Invoices",
        path: "/billing/invoices",
        icon: FileText,
        access: AuthAccess.InvoicesView,
        placeholder: true,
      },
      {
        label: "Order Requests",
        path: "/billing/order-requests",
        icon: ShoppingCart,
        access: AuthAccess.OrderRequestsView,
        placeholder: true,
      },
      {
        label: "Royalty Fee",
        path: "/billing/royalty-fee",
        icon: Receipt,
        access: AuthAccess.RoyaltyView,
        placeholder: true,
      },
    ],
  },
  {
    label: "Franchisee Order Portal",
    path: "/order-portal",
    icon: Globe,
    access: AuthAccess.OrderPortalView,
    placeholder: true,
  },
  {
    label: "Inventory",
    path: "/inventory",
    icon: Package,
    access: AuthAccess.InventoryView,
    placeholder: true,
    children: [
      {
        label: "Daily Stock Check",
        path: "/inventory/daily-stock-check",
        icon: ClipboardCheck,
        access: AuthAccess.StockCheckView,
        placeholder: true,
      },
      {
        label: "Movement Report",
        path: "/inventory/movement-report",
        icon: ChartNoAxesCombined,
        access: AuthAccess.MovementReportView,
        placeholder: true,
      },
    ],
  },
  {
    label: "Administration",
    path: "/administration",
    icon: Shield,
    access: AuthAccess.AdministrationView,
    children: [
      {
        label: "Users",
        path: "/administration/users",
        icon: Users,
        access: AuthAccess.UsersView,
        children: [
          {
            label: "Admin Role Settings",
            path: "/administration/users/role-settings",
            icon: Shield,
            access: AuthAccess.UserAccessEdit,
            hidden: true,
          },
        ],
      },
    ],
  },
];

export function allowedMenus(
  access: AuthAccess[],
  items = authorizeMenus,
): NavItem[] {
  return items
    .filter((item) => !item.hidden)
    .flatMap((item) => {
      const children = item.children
        ? allowedMenus(access, item.children)
        : undefined;
      if (!access.includes(item.access) && !children?.length) return [];
      return [
        {
          ...item,
          path: access.includes(item.access) ? item.path : children![0].path,
          children,
        },
      ];
    });
}
export function routeTrail(path: string, items = authorizeMenus): NavItem[] {
  for (const item of items) {
    const child = item.children ? routeTrail(path, item.children) : [];
    if (child.length) return [item, ...child];
    if (path === item.path || path.startsWith(item.path + "/")) return [item];
  }
  return [];
}
export function allMenus(items = authorizeMenus): NavItem[] {
  return items.flatMap((item) => [item, ...allMenus(item.children ?? [])]);
}

export function authorizedLanding(
  access: AuthAccess[],
  requested = "/dashboard",
) {
  const path =
    requested.startsWith("/") && !requested.startsWith("//")
      ? requested
      : "/dashboard";
  const trail = routeTrail(path),
    required = trail[trail.length - 1]?.access;
  return required && !access.includes(required)
    ? (allowedMenus(access)[0]?.path ?? "/dashboard")
    : path;
}
