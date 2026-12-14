import {
  CheckOutlined,
  DeleteOutlined,
  EditOutlined,
  LoginOutlined,
  LogoutOutlined,
  PlusOutlined,
  StopOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { AuditAction } from "../interface/audit.ts";

export type AuditTone =
  "neutral" | "primary" | "success" | "warning" | "danger";

export interface AuditActionInfo {
  /** For filters and the report: "Voucher posted". */
  label: string;
  /** On a voucher's history: "Posted". */
  verb: string;
  icon: ReactNode;
  tone: AuditTone;
  group: "Vouchers" | "Sign-in";
}

export const AUDIT_ACTION_INFO: Record<AuditAction, AuditActionInfo> = {
  "voucher.create": {
    label: "Voucher created",
    verb: "Created as a draft",
    icon: <PlusOutlined />,
    tone: "primary",
    group: "Vouchers",
  },
  "voucher.update": {
    label: "Voucher edited",
    verb: "Edited",
    icon: <EditOutlined />,
    tone: "warning",
    group: "Vouchers",
  },
  "voucher.post": {
    label: "Voucher posted",
    verb: "Posted",
    icon: <CheckOutlined />,
    tone: "success",
    group: "Vouchers",
  },
  "voucher.cancel": {
    label: "Voucher cancelled",
    verb: "Cancelled",
    icon: <StopOutlined />,
    tone: "danger",
    group: "Vouchers",
  },
  "voucher.delete": {
    label: "Draft deleted",
    verb: "Deleted",
    icon: <DeleteOutlined />,
    tone: "danger",
    group: "Vouchers",
  },
  "auth.login": {
    label: "Signed in",
    verb: "Signed in",
    icon: <LoginOutlined />,
    tone: "neutral",
    group: "Sign-in",
  },
  "auth.login_failed": {
    label: "Sign-in failed",
    verb: "Sign-in failed",
    icon: <WarningOutlined />,
    tone: "danger",
    group: "Sign-in",
  },
  "auth.logout": {
    label: "Signed out",
    verb: "Signed out",
    icon: <LogoutOutlined />,
    tone: "neutral",
    group: "Sign-in",
  },
};
