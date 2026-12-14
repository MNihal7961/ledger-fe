import type { FC } from "react";
import { Navigate, Route, Routes } from "react-router";
import ProtectedRoute from "../components/auth/ProtectedRoute.tsx";
import PublicOnlyRoute from "../components/auth/PublicOnlyRoute.tsx";
import AppLayout from "../layouts/AppLayout/AppLayout.tsx";
import AuthLayout from "../layouts/AuthLayout/AuthLayout.tsx";
import ChangePasswordPage from "../pages/ChangePassword/ChangePasswordPage.tsx";
import HomePage from "../pages/Home/HomePage.tsx";
import LoginPage from "../pages/Login/LoginPage.tsx";
import { PATHS } from "./paths.ts";

const AppRoutes: FC = () => (
  <Routes>
    <Route element={<PublicOnlyRoute />}>
      <Route element={<AuthLayout />}>
        <Route path={PATHS.login} element={<LoginPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path={PATHS.home} element={<HomePage />} />
        <Route path={PATHS.changePassword} element={<ChangePasswordPage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to={PATHS.home} replace />} />
  </Routes>
);

export default AppRoutes;
