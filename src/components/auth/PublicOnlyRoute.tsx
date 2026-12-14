import type { FC } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../context/auth/useAuth.ts";
import { PATHS, type LoginLocationState } from "../../routes/paths.ts";
import FullPageLoader from "../common/FullPageLoader.tsx";

const PublicOnlyRoute: FC = () => {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageLoader />;

  if (status === "authenticated") {
    const from = (location.state as LoginLocationState | null)?.from;
    const target = from
      ? `${from.pathname}${from.search}${from.hash}`
      : PATHS.home;
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
};

export default PublicOnlyRoute;
