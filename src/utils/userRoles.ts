import type { RoleAssignmentInput, UserAssignment } from "../interface/user.ts";

export interface UserRoleDraft {
  globalRoleId: string | null;
  branchRoles: Record<string, string>;
}

export const toRoleDraft = (assignments: UserAssignment[]): UserRoleDraft => {
  const draft: UserRoleDraft = { globalRoleId: null, branchRoles: {} };
  for (const assignment of assignments) {
    if (assignment.scope === "global") draft.globalRoleId = assignment.role.id;
    else if (assignment.branch) {
      draft.branchRoles[assignment.branch.id] = assignment.role.id;
    }
  }
  return draft;
};

export const toAssignments = (draft: UserRoleDraft): RoleAssignmentInput[] => [
  ...(draft.globalRoleId
    ? [{ branchId: null, roleId: draft.globalRoleId }]
    : []),
  ...Object.entries(draft.branchRoles)
    .filter(([, roleId]) => Boolean(roleId))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([branchId, roleId]) => ({ branchId, roleId })),
];

export const sameAssignments = (a: UserRoleDraft, b: UserRoleDraft): boolean =>
  JSON.stringify(toAssignments(a)) === JSON.stringify(toAssignments(b));
