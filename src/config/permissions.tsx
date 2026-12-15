import {
  AppstoreOutlined,
  AuditOutlined,
  BankOutlined,
  BarChartOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  FileTextOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

export interface PermissionModule {
  key: string;
  label: string;
  icon: ReactNode;
  // every action the backend has for this module, in display order
  actions: string[];
}

// backend permission keys ("module.action") by module, in display order;
// a module the backend adds later still shows, after these
export const PERMISSION_MODULES: PermissionModule[] = [
  {
    key: "voucher",
    label: "Vouchers",
    icon: <FileTextOutlined />,
    actions: ["view", "create", "edit", "post", "cancel", "delete"],
  },
  {
    key: "master",
    label: "Masters",
    icon: <DatabaseOutlined />,
    actions: ["view", "manage"],
  },
  {
    key: "period",
    label: "Financial years",
    icon: <CalendarOutlined />,
    actions: ["view", "manage"],
  },
  {
    key: "report",
    label: "Reports",
    icon: <BarChartOutlined />,
    actions: ["view"],
  },
  {
    key: "user",
    label: "Users",
    icon: <TeamOutlined />,
    actions: ["view", "manage"],
  },
  {
    key: "permission",
    label: "Roles & permissions",
    icon: <SafetyCertificateOutlined />,
    actions: ["manage"],
  },
  {
    key: "company",
    label: "Companies & branches",
    icon: <BankOutlined />,
    actions: ["manage"],
  },
  {
    key: "audit",
    label: "Audit trail",
    icon: <AuditOutlined />,
    actions: ["view"],
  },
];

export const ACTION_LABELS: Record<string, string> = {
  view: "View",
  create: "Create",
  edit: "Edit posted",
  post: "Post",
  cancel: "Cancel",
  delete: "Delete drafts",
  manage: "Manage",
};

// a module the app doesn't know yet: its key as the label, a generic icon
export const unknownModule = (
  key: string,
  actions: string[],
): PermissionModule => ({
  key,
  label: key,
  icon: <AppstoreOutlined />,
  actions,
});

export const actionLabel = (action: string): string =>
  ACTION_LABELS[action] ?? action;
