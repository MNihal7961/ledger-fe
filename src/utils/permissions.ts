import type { RoleAssignment } from "../interface/auth.ts";

export const getPermissions = (
  roles: RoleAssignment[],
  branchId?: string | null,
): Set<string> => {
  const permissions = new Set<string>();
  for (const assignment of roles) {
    const applies =
      assignment.scope === "global" ||
      (branchId != null && assignment.branchId === branchId);
    if (applies) assignment.permissions.forEach((key) => permissions.add(key));
  }
  return permissions;
};
