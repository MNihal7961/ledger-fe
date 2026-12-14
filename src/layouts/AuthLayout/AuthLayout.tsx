import { CheckCircleFilled } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import { Outlet } from "react-router";
import AppLogo from "../../components/common/AppLogo.tsx";
import "./AuthLayout.scss";

const FEATURES = [
  "Double-entry vouchers that always balance",
  "Roles and permissions for each branch",
  "A full audit trail of every change",
];

const AuthLayout: FC = () => (
  <div className="auth-layout">
    <aside className="auth-layout-brand">
      <div className="auth-layout-logo" role="img" aria-label="Ledger">
        <AppLogo size={40} inverse />
        <Typography.Text className="auth-layout-logo-text">
          edger
        </Typography.Text>
      </div>

      <div className="auth-layout-brand-body">
        <Typography.Title level={1} className="auth-layout-brand-title">
          Accounting for every branch, in one place
        </Typography.Title>
        <Typography.Paragraph className="auth-layout-brand-text">
          Record sales, purchases, receipts, payments and journals. Every
          voucher posts balanced ledger entries, and reports are always up to
          date.
        </Typography.Paragraph>
        <ul className="auth-layout-features">
          {FEATURES.map((feature) => (
            <li key={feature} className="auth-layout-feature">
              <CheckCircleFilled className="auth-layout-feature-icon" />
              <Typography.Text className="auth-layout-feature-text">
                {feature}
              </Typography.Text>
            </li>
          ))}
        </ul>
      </div>

      <Typography.Text className="auth-layout-brand-footer">
        © {new Date().getFullYear()} Ledger
      </Typography.Text>
    </aside>

    <main className="auth-layout-main">
      <Outlet />
    </main>
  </div>
);

export default AuthLayout;
