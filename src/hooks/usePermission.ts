import { useCallback } from "react";
import { useAuth } from "../context/auth/useAuth.ts";
import { useBranch } from "../context/branch/useBranch.ts";
import type { PermissionKey, PermissionScope } from "../interface/auth.ts";

/**
 * Returns can(key, scope): whether the server will allow it right now.
 * "branch" (default) uses the active branch's permissions, which include global
 * roles; "global" uses global roles only, as the server does for companies and roles.
 * Only for showing or hiding UI: the server checks again on every request.
 */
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
