import { CheckCircleFilled } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import { Outlet } from "react-router";
import AppWordmark from "../../components/common/AppWordmark.tsx";
import "./AuthLayout.scss";

const FEATURES = [
  "Double-entry vouchers that always balance",
  "Roles and permissions for each branch",
  "A full audit trail of every change",
];

const AuthLayout: FC = () => (
  <div className="auth-layout">
    <aside className="auth-layout-brand">
      <AppWordmark size={40} inverse className="auth-layout-logo" />

      <div className="auth-layout-brand-body">
        <Typography.Title level={1} className="auth-layout-brand-title">
          Accounting for every branch, in one place
        </Typography.Title>
        <Typography.Paragraph className="auth-layout-brand-text">
          Record sales, purchases, receipts, payments and journals. Every
          voucher posts balanced ledger entries, and reports are always up to
          date.
        </Typography.Paragraph>
        {/* A picture of the product, not real figures: bars and a balanced check. */}
        <div className="auth-layout-preview" aria-hidden="true">
          <div className="auth-layout-preview-head">
            <span className="auth-layout-preview-line auth-layout-preview-line-title" />
            <span className="auth-layout-preview-chip">
              <CheckCircleFilled /> Debits = Credits
            </span>
          </div>
          <div className="auth-layout-preview-bars">
            {[38, 52, 44, 66, 58, 74, 63, 88].map((height, index) => (
              <span
                key={index}
                className="auth-layout-preview-bar"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <div className="auth-layout-preview-foot">
            <span className="auth-layout-preview-line" />
            <span className="auth-layout-preview-line auth-layout-preview-line-short" />
          </div>
        </div>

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
