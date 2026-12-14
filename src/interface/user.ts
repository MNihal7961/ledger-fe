export type UserStatus = "active" | "inactive" | "suspended";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  isEmailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Ref {
  id: string;
  code: string;
  name: string;
}

export interface UserAssignment {
  id: string;
  scope: "global" | "branch";
  company: Ref | null;
  branch: Ref | null;
  role: { id: string; name: string };
  isActive: boolean;
}

export interface ManagedUser extends User {
  assignments: UserAssignment[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UsersResponse {
  users: ManagedUser[];
  pagination: Pagination;
}

export interface ListUsersParams {
  page: number;
  limit: number;
  search?: string;
  status?: UserStatus;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  status?: UserStatus;
}

export interface UpdateUserRequest {
  name?: string;
  phone?: string | null;
  status?: UserStatus;
}

export interface RoleAssignmentInput {
  branchId: string | null;
  roleId: string;
}

export interface SetUserRolesRequest {
  assignments: RoleAssignmentInput[];
}
