import { Button, Result } from "antd";
import type { FC, ReactNode } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/auth/useAuth.ts";
import type { PermissionKey } from "../../interface/auth.ts";
import { PATHS } from "../../routes/paths.ts";

interface RequirePermissionProps {
  permission?: PermissionKey;
  children: ReactNode;
}

/**
 * Blocks a page the user can't open, even when they type its URL. The API checks
 * again on every request; this only keeps the UI honest.
 */
const RequirePermission: FC<RequirePermissionProps> = ({
  permission,
  children,
}) => {
  const { hasPermission } = useAuth();
  const navigate = useNavigate();

  // TODO: pass the active branch once the branch switcher exists; until then
  // only global roles count.
  if (permission && !hasPermission(permission)) {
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
