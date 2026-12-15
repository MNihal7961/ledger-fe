import { useCallback } from "react";
import { useAuth } from "../context/auth/useAuth.ts";
import { useBranch } from "../context/branch/useBranch.ts";
import type { PermissionKey, PermissionScope } from "../interface/auth.ts";

// "branch" (default) includes global roles, "global" is global roles only (companies, roles)
// only for showing or hiding UI, the server checks again on every request
export const usePermission = () => {
  const { hasPermission } = useAuth();
  const { activeBranch } = useBranch();

  return useCallback(
    (key: PermissionKey, scope: PermissionScope = "branch"): boolean =>
      scope === "global" || !activeBranch
        ? hasPermission(key)
        : activeBranch.permissions.includes(key),
    [hasPermission, activeBranch],
  );
};
