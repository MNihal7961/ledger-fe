import type { FC, ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router";
import ProtectedRoute from "../components/auth/ProtectedRoute.tsx";
import PublicOnlyRoute from "../components/auth/PublicOnlyRoute.tsx";
import RequirePermission from "../components/auth/RequirePermission.tsx";
import BranchProvider from "../context/branch/BranchProvider.tsx";
import { NAV_LINKS } from "../config/navigation.tsx";
import AppLayout from "../layouts/AppLayout/AppLayout.tsx";
import AuthLayout from "../layouts/AuthLayout/AuthLayout.tsx";
import AuditPage from "../pages/Audit/AuditPage.tsx";
import CompaniesPage from "../pages/Companies/CompaniesPage.tsx";
import CompanyDetailPage from "../pages/Companies/CompanyDetailPage.tsx";
import ProfilePage from "../pages/Profile/ProfilePage.tsx";
import FinancialYearsPage from "../pages/FinancialYears/FinancialYearsPage.tsx";
import HomePage from "../pages/Home/HomePage.tsx";
import LedgerPage from "../pages/Ledgers/LedgerPage.tsx";
import LoginPage from "../pages/Login/LoginPage.tsx";
import AccountsPage from "../pages/Masters/AccountsPage.tsx";
import ItemsPage from "../pages/Masters/ItemsPage.tsx";
import PartiesPage from "../pages/Masters/PartiesPage.tsx";
import TaxesPage from "../pages/Masters/TaxesPage.tsx";
import PlaceholderPage from "../pages/Placeholder/PlaceholderPage.tsx";
import BalanceSheetPage from "../pages/Reports/BalanceSheetPage.tsx";
import DayBookPage from "../pages/Reports/DayBookPage.tsx";
import PartyAgeingPage from "../pages/Reports/PartyAgeingPage.tsx";
import ProfitLossPage from "../pages/Reports/ProfitLossPage.tsx";
import ReportsPage from "../pages/Reports/ReportsPage.tsx";
import TrialBalancePage from "../pages/Reports/TrialBalancePage.tsx";
import VatReportPage from "../pages/Reports/VatReportPage.tsx";
import RolesPage from "../pages/Roles/RolesPage.tsx";
import UsersPage from "../pages/Users/UsersPage.tsx";
import VoucherDetailPage from "../pages/Vouchers/VoucherDetailPage.tsx";
import VoucherTypePage from "../pages/Vouchers/VoucherTypePage.tsx";
import VouchersPage from "../pages/Vouchers/VouchersPage.tsx";
import { newVoucherPath, VOUCHER_TYPES } from "../config/voucherTypes.tsx";
import { PATHS } from "./paths.ts";

const PAGES: Record<string, ReactNode> = {
  [PATHS.home]: <HomePage />,
  [PATHS.vouchers]: <VouchersPage />,
  ...Object.fromEntries(
    VOUCHER_TYPES.map((type) => [
      type.path,
      <VoucherTypePage key={type.code} type={type} />,
    ]),
  ),
  [PATHS.companies]: <CompaniesPage />,
  [PATHS.users]: <UsersPage />,
  [PATHS.roles]: <RolesPage />,
  [PATHS.financialYears]: <FinancialYearsPage />,
  [PATHS.accounts]: <AccountsPage />,
  [PATHS.customers]: <PartiesPage key="customer" type="customer" />,
  [PATHS.suppliers]: <PartiesPage key="supplier" type="supplier" />,
  [PATHS.items]: <ItemsPage />,
  [PATHS.taxes]: <TaxesPage />,
  [PATHS.accountLedger]: <LedgerPage key="account" kind="account" />,
  [PATHS.customerLedger]: <LedgerPage key="customer" kind="customer" />,
  [PATHS.supplierLedger]: <LedgerPage key="supplier" kind="supplier" />,
  [PATHS.reports]: <ReportsPage />,
  [PATHS.trialBalance]: <TrialBalancePage />,
  [PATHS.dayBook]: <DayBookPage />,
  [PATHS.profitAndLoss]: <ProfitLossPage />,
  [PATHS.balanceSheet]: <BalanceSheetPage />,
  [PATHS.partyAgeing]: <PartyAgeingPage />,
  [PATHS.vatReport]: <VatReportPage />,
  [PATHS.audit]: <AuditPage />,
};

const AppRoutes: FC = () => (
  <Routes>
    <Route element={<PublicOnlyRoute />}>
      <Route element={<AuthLayout />}>
        <Route path={PATHS.login} element={<LoginPage />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute />}>
      <Route
        element={
          <BranchProvider>
            <AppLayout />
          </BranchProvider>
        }
      >
        {NAV_LINKS.map((link) => (
          <Route
            key={link.path}
            path={link.path}
            element={
              <RequirePermission
                permission={link.permission}
                scope={link.scope}
              >
                {PAGES[link.path] ?? <PlaceholderPage link={link} />}
              </RequirePermission>
            }
          />
        ))}
        {VOUCHER_TYPES.flatMap((type) => [
          // the form is a drawer on the type's page now, this keeps old links working
          <Route
            key={`${type.code}-new`}
            path={`${type.path}/new`}
            element={
              <RequirePermission permission="voucher.create">
                <Navigate to={newVoucherPath(type)} replace />
              </RequirePermission>
            }
          />,
          <Route
            key={`${type.code}-detail`}
            path={`${type.path}/:voucherId`}
            element={
              <RequirePermission permission="voucher.view">
                <VoucherDetailPage key={type.code} type={type} />
              </RequirePermission>
            }
          />,
        ])}
        <Route
          path={`${PATHS.companies}/:companyId`}
          element={
            <RequirePermission permission="company.manage" scope="global">
              <CompanyDetailPage />
            </RequirePermission>
          }
        />
        <Route path={PATHS.profile} element={<ProfilePage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to={PATHS.home} replace />} />
  </Routes>
);

export default AppRoutes;
