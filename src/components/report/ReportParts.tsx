import { CheckCircleFilled, WarningFilled } from "@ant-design/icons";
import { Button, Result, Skeleton, Typography } from "antd";
import type { FC, ReactNode } from "react";
import type { Balance } from "../../interface/ledger.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { formatAmount } from "../../utils/money.ts";
import "./ReportParts.scss";

const isZero = (amount: string) => !/[1-9]/.test(amount);

/** An amount: negatives in red, zero as a dash where `dashZero`. */
export const Money: FC<{
  value: string;
  strong?: boolean;
  dashZero?: boolean;
}> = ({ value, strong, dashZero }) =>
  dashZero && isZero(value) ? (
    <Typography.Text type="secondary">—</Typography.Text>
  ) : (
    <Typography.Text
      strong={strong}
      className={`report-money${value.startsWith("-") && !isZero(value) ? " report-negative" : ""}`}
    >
      {formatAmount(value)}
    </Typography.Text>
  );

/** A balance with its side: 1,499.50 Dr. */
export const BalanceMoney: FC<{ balance: Balance; strong?: boolean }> = ({
  balance,
  strong,
}) =>
  !balance.side ? (
    <Typography.Text type="secondary">—</Typography.Text>
  ) : (
    <Typography.Text strong={strong} className="report-money">
      {formatAmount(balance.amount)}
      <span className={`report-side report-side-${balance.side.toLowerCase()}`}>
        {balance.side}
      </span>
    </Typography.Text>
  );

/** A headline figure above a report. */
export const ReportTile: FC<{
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "good" | "bad";
}> = ({ label, value, hint, tone }) => (
  <div className={`report-tile${tone ? ` report-tile-${tone}` : ""}`}>
    <Typography.Text type="secondary" className="report-tile-label">
      {label}
    </Typography.Text>
    <div className="report-tile-value">{value}</div>
    {hint && (
      <Typography.Text type="secondary" className="report-tile-hint">
        {hint}
      </Typography.Text>
    )}
  </div>
);

export const ReportTiles: FC<{ children: ReactNode; loading?: boolean }> = ({
  children,
  loading,
}) => (
  <div className="report-tiles">
    {loading
      ? [0, 1, 2].map((index) => (
          <div key={index} className="report-tile">
            <Skeleton active paragraph={{ rows: 1 }} />
          </div>
        ))
      : children}
  </div>
);

/** "Balanced" with a tick, or what's off. Debits = credits is the books' proof. */
export const BalancedBadge: FC<{ balanced: boolean; label?: string }> = ({
  balanced,
  label,
}) => (
  <span
    className={`report-balanced ${balanced ? "report-balanced-ok" : "report-balanced-off"}`}
  >
    {balanced ? <CheckCircleFilled /> : <WarningFilled />}
    {label ?? (balanced ? "Balanced" : "Not balanced")}
  </span>
);

/** Why a report didn't load, with a way to try again. */
export const ReportError: FC<{ error: Error; onRetry: () => void }> = ({
  error,
  onRetry,
}) => {
  const scopeDenied =
    error instanceof ApiError && error.code === "REPORT_SCOPE_DENIED";
  return (
    <section className="report-panel">
      <Result
        status={scopeDenied ? "403" : "error"}
        title={
          scopeDenied
            ? "All branches needs a company-wide role"
            : "Couldn't load the report"
        }
        subTitle={
          scopeDenied
            ? "Your roles are per branch, so you can see this branch's figures only."
            : error.message
        }
        extra={!scopeDenied && <Button onClick={onRetry}>Try again</Button>}
      />
    </section>
  );
};
