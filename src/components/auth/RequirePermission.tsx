import { Button, Result } from "antd";
import type { FC, ReactNode } from "react";
import { useNavigate } from "react-router";
import { usePermission } from "../../hooks/usePermission.ts";
import type { PermissionKey, PermissionScope } from "../../interface/auth.ts";
import { PATHS } from "../../routes/paths.ts";

interface RequirePermissionProps {
  permission?: PermissionKey;
  scope?: PermissionScope;
  children: ReactNode;
}

/**
 * Blocks a page the user can't open, even when they type its URL. The API checks
 * again on every request; this only keeps the UI honest.
 */
const RequirePermission: FC<RequirePermissionProps> = ({
  permission,
  scope,
  children,
}) => {
  const can = usePermission();
  const navigate = useNavigate();

  if (permission && !can(permission, scope)) {
    return (
      <Result
        status="403"
        title="No access"
        subTitle="You don't have permission to open this page."
        extra={
          <Button type="primary" onClick={() => navigate(PATHS.home)}>
            Go to dashboard
          </Button>
        }
      />
    );
  }

  return children;
};

export default RequirePermission;
