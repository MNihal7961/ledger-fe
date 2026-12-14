import type { ListUsersParams } from "../../interface/user.ts";

export const queryKeys = {
  myBranches: ["branches", "mine"] as const,
  companies: ["companies"] as const,
  company: (companyId: string) => ["companies", companyId] as const,
  companyBranches: (companyId: string) =>
    ["companies", companyId, "branches"] as const,
  roles: ["roles"] as const,
  permissions: ["permissions"] as const,
  users: ["users"] as const,
  userList: (params: ListUsersParams) => ["users", "list", params] as const,
};
