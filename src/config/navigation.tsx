import {
  AuditOutlined,
  BarChartOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  SettingOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { PermissionKey, PermissionScope } from "../interface/auth.ts";

/** A page in the side menu. Its path is also its route. */
export interface NavLink {
  path: string;
  label: string;
  icon?: ReactNode;
  /** Needed to see the link and open the page. Defaults to the group's permission. */
  permission?: PermissionKey;
  /** Where the server checks it. Defaults to the group's scope, then "branch". */
  scope?: PermissionScope;
}

/** A menu page as routed: also knows the section it sits in. */
export interface RoutedNavLink extends NavLink {
  section?: { label: string; icon: ReactNode };
}

/** A collapsible section of the side menu. */
export interface NavGroup {
  key: string;
  label: string;
  icon: ReactNode;
  permission?: PermissionKey;
  scope?: PermissionScope;
  children: NavLink[];
}

export type NavItem = NavLink | NavGroup;

export const isNavGroup = (item: NavItem): item is NavGroup =>
  "children" in item;

/**
 * The side menu, from the assignment's modules. One source for both the menu
 * and the routes (src/routes/AppRoutes.tsx).
 * Items without a permission are open to every logged-in user: the API has no
 * permission key for the audit log yet.
 */
export const NAVIGATION: NavItem[] = [
  { path: "/", label: "Dashboard", icon: <DashboardOutlined /> },
  {
    key: "vouchers",
    label: "Vouchers",
    icon: <FileTextOutlined />,
    permission: "voucher.view",
    children: [
      { path: "/vouchers", label: "All vouchers" },
      { path: "/vouchers/sales-invoices", label: "Sales invoices" },
      { path: "/vouchers/purchase-invoices", label: "Purchase invoices" },
      { path: "/vouchers/receipts", label: "Receipts" },
      { path: "/vouchers/payments", label: "Payments" },
      { path: "/vouchers/journals", label: "Journals" },
      { path: "/vouchers/credit-notes", label: "Credit notes" },
      { path: "/vouchers/debit-notes", label: "Debit notes" },
    ],
  },
  {
    key: "masters",
    label: "Masters",
    icon: <DatabaseOutlined />,
    permission: "master.view",
    children: [
      { path: "/masters/accounts", label: "Chart of accounts" },
      { path: "/masters/customers", label: "Customers" },
      { path: "/masters/suppliers", label: "Suppliers" },
      { path: "/masters/items", label: "Items" },
      { path: "/masters/taxes", label: "Tax rates" },
    ],
  },
  {
    key: "reports",
    label: "Reports",
    icon: <BarChartOutlined />,
    permission: "report.view",
    children: [
      { path: "/reports/statement", label: "Account statement" },
      { path: "/reports/trial-balance", label: "Trial balance" },
      { path: "/reports/day-book", label: "Day book" },
      { path: "/reports/profit-and-loss", label: "Profit & loss" },
      { path: "/reports/balance-sheet", label: "Balance sheet" },
      { path: "/reports/party-ageing", label: "Party ageing" },
      { path: "/reports/vat", label: "VAT report" },
    ],
  },
  { path: "/audit", label: "Audit trail", icon: <AuditOutlined /> },
  {
    key: "administration",
    label: "Administration",
    icon: <SettingOutlined />,
    // The server checks these against global roles only, not the active branch
    // (except financial years, below).
    scope: "global",
    children: [
      { path: "/admin/users", label: "Users", permission: "user.view" },
      {
        path: "/admin/roles",
        label: "Roles & permissions",
        permission: "permission.manage",
      },
      {
        path: "/admin/companies",
        label: "Companies & branches",
        permission: "company.manage",
      },
      {
        path: "/admin/financial-years",
        label: "Financial years",
        permission: "period.view",
        // Unlike the rest of this section, checked in the active branch.
        scope: "branch",
      },
    ],
  },
];

/**
 * Every page in the menu, with the permission it needs (its own or its group's)
 * and the section it belongs to.
 */
export const NAV_LINKS: RoutedNavLink[] = NAVIGATION.flatMap((item) =>
  isNavGroup(item)
    ? item.children.map((link) => ({
        ...link,
        permission: link.permission ?? item.permission,
        scope: link.scope ?? item.scope,
        section: { label: item.label, icon: item.icon },
      }))
    : [item],
);
