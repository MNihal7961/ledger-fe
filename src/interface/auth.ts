import type { MessageResponse } from "./api.ts";
import type { User } from "./user.ts";

export type PermissionKey =
  | "voucher.view"
  | "voucher.create"
  | "voucher.edit"
  | "voucher.post"
  | "voucher.cancel"
  | "voucher.delete"
  | "report.view"
  | "audit.view"
  | "user.view"
  | "user.manage"
  | "permission.manage"
  | "company.manage"
  | "master.view"
  | "master.manage"
  | "period.view"
  | "period.manage";

/**
 * Where the server checks a permission. "branch": the active branch's role plus
 * global roles. "global": global roles only (companies, roles and permissions).
 */
export type PermissionScope = "branch" | "global";

export interface RoleAssignment {
  scope: "global" | "branch";
  companyId: string | null;
  branchId: string | null;
  role: { id: string; name: string };
  permissions: string[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AccessTokenResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export interface LoginResponse extends AccessTokenResponse {
  user: User;
}

export interface MeResponse {
  user: User;
  roles: RoleAssignment[];
}

export interface LogoutAllResponse extends MessageResponse {
  revokedSessions: number;
}
