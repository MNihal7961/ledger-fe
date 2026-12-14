import {
  PERMISSION_MODULES,
  unknownModule,
  type PermissionModule,
} from "../config/permissions.tsx";
import type { Permission, Role } from "../interface/role.ts";

export interface PermissionGroup {
  module: PermissionModule;
  permissions: Permission[];
}

export const groupPermissions = (
  permissions: Permission[],
): PermissionGroup[] => {
  const byModule = new Map<string, Permission[]>();
  for (const permission of permissions) {
    byModule.set(permission.module, [
      ...(byModule.get(permission.module) ?? []),
      permission,
    ]);
  }

  const known = PERMISSION_MODULES.filter((module) => byModule.has(module.key));
  const unknown = [...byModule.keys()]
    .filter((key) => !PERMISSION_MODULES.some((module) => module.key === key))
    .sort()
    .map((key) =>
      unknownModule(
        key,
        (byModule.get(key) ?? []).map((item) => item.action),
      ),
    );

  return [...known, ...unknown].map((module) => {
    const order = (action: string) => {
      const index = module.actions.indexOf(action);
      return index === -1 ? module.actions.length : index;
    };
    return {
      module,
      permissions: [...(byModule.get(module.key) ?? [])].sort(
        (a, b) =>
          order(a.action) - order(b.action) || a.key.localeCompare(b.key),
      ),
    };
  });
};

/** Unsaved permission lists, by role id. A role not in it is unchanged. */
export type RoleDraft = Record<string, string[]>;

/** The role's permissions as they would be saved: the draft's, else the server's. */
export const effectivePermissions = (role: Role, draft: RoleDraft): string[] =>
  draft[role.id] ?? role.permissions;

/** Turns `keys` on or off for one role. Keeps the list sorted and without repeats. */
export const setPermissions = (
  draft: RoleDraft,
  role: Role,
  keys: string[],
  on: boolean,
): RoleDraft => {
  const current = new Set(effectivePermissions(role, draft));
  for (const key of keys) {
    if (on) current.add(key);
    else current.delete(key);
  }
  return { ...draft, [role.id]: [...current].sort() };
};

export interface RoleChange {
  role: Role;
  /** The full list to send to the server. */
  permissions: string[];
  added: string[];
  removed: string[];
}

/**
 * Roles whose draft differs from the server, with what each gains and loses.
 * A role edited back to its saved state is not a change.
 */
export const getRoleChanges = (roles: Role[], draft: RoleDraft): RoleChange[] =>
  roles.flatMap((role) => {
    const next = draft[role.id];
    if (!next || !role.editable) return [];
    const before = new Set(role.permissions);
    const after = new Set(next);
    const added = next.filter((key) => !before.has(key));
    const removed = role.permissions.filter((key) => !after.has(key));
    return added.length || removed.length
      ? [{ role, permissions: next, added, removed }]
      : [];
  });
