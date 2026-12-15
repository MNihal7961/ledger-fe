import type {
  PermissionsResponse,
  Role,
  RolesResponse,
} from "../interface/role.ts";
import { apiClient } from "./api/apiClient.ts";

class RoleService {
  async listRoles() {
    const response = await apiClient.get<RolesResponse>("/roles");
    return response.data.roles;
  }

  async listPermissions() {
    const response = await apiClient.get<PermissionsResponse>("/permissions");
    return response.data.permissions;
  }

  // no toast here: the page saves several roles at once and shows one message
  async updateRolePermissions(roleId: string, permissions: string[]) {
    const response = await apiClient.put<Role>(`/roles/${roleId}/permissions`, {
      permissions,
    });
    return response.data;
  }
}

const roleService = new RoleService();

export default roleService;
