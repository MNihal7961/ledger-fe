import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/auth/useAuth.ts";
import * as authService from "../../services/auth.service.ts";
import * as roleService from "../../services/role.service.ts";
import { queryKeys } from "./queryKeys.ts";

export const useRolesQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.roles,
    queryFn: roleService.listRoles,
    enabled,
  });

export const usePermissionsQuery = () =>
  useQuery({
    queryKey: queryKeys.permissions,
    queryFn: roleService.listPermissions,
  });

export interface RolePermissionsChange {
  roleId: string;
  permissions: string[];
}

export const useSaveRolePermissionsMutation = () => {
  const queryClient = useQueryClient();
  const { signIn } = useAuth();

  return useMutation({
    mutationFn: async (changes: RolePermissionsChange[]) => {
      for (const { roleId, permissions } of changes) {
        await roleService.updateRolePermissions(roleId, permissions);
      }
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.roles }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myBranches }),
        authService.getMe().then(signIn),
      ]);
    },
  });
};
