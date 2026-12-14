import type { FC } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../context/auth/useAuth.ts";
import { PATHS, type LoginLocationState } from "../../routes/paths.ts";
import FullPageLoader from "../common/FullPageLoader.tsx";

const ProtectedRoute: FC = () => {
  const { status, endReason } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageLoader />;

  if (status === "unauthenticated") {
    const userLeft =
      endReason === "logged-out" || endReason === "password-changed";
    const state: LoginLocationState | undefined = userLeft
      ? undefined
      : { from: location };
    return <Navigate to={PATHS.login} replace state={state} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
