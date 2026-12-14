import type {
  Permission,
  PermissionsResponse,
  Role,
  RolesResponse,
} from "../interface/role.ts";
import { apiClient } from "./api/apiClient.ts";

export const listRoles = async (): Promise<Role[]> => {
  const { data } = await apiClient.get<RolesResponse>("/roles");
  return data.roles;
};

export const listPermissions = async (): Promise<Permission[]> => {
  const { data } = await apiClient.get<PermissionsResponse>("/permissions");
  return data.permissions;
};

/**
 * Replaces the role's permissions with `permissions`. No toast of its own: the
 * page saves several roles at once and shows one message for all of them.
 */
export const updateRolePermissions = async (
  roleId: string,
  permissions: string[],
): Promise<Role> => {
  const { data } = await apiClient.put<Role>(`/roles/${roleId}/permissions`, {
    permissions,
  });
  return data;
};
