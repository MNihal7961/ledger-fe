import { ClockCircleOutlined, RightOutlined } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import {
  newVoucherPath,
  VOUCHER_TYPES,
} from "../../../config/voucherTypes.tsx";
import type { Dashboard } from "../../../interface/report.ts";
import { PATHS } from "../../../routes/paths.ts";
import ChartCard from "./ChartCard.tsx";
import "./YearSummary.scss";

const QUICK_TYPES = ["SI", "RV", "PV", "JV"];

const STATUSES: {
  key: keyof Dashboard["vouchers"];
  label: string;
  status: string;
}[] = [
  { key: "posted", label: "Posted", status: "posted" },
  { key: "draft", label: "Drafts", status: "draft" },
  { key: "cancelled", label: "Cancelled", status: "cancelled" },
];

interface YearSummaryProps {
  vouchers: Dashboard["vouchers"];
  yearLabel: string;
  // the counts cover this period, so the links open the list on it
  from: string;
  to: string;
  canCreate: boolean;
}

const YearSummary: FC<YearSummaryProps> = ({
  vouchers,
  yearLabel,
  from,
  to,
  canCreate,
}) => {
  const listPath = (status?: string) =>
    `${PATHS.vouchers}?${status ? `status=${status}&` : ""}from=${from}&to=${to}`;
  const total = vouchers.posted + vouchers.draft + vouchers.cancelled;

  return (
    <ChartCard
      title="Vouchers"
      subtitle={yearLabel}
      extra={
        <Link to={listPath()} className="year-summary-all">
          View all <RightOutlined />
        </Link>
      }
      chart={
        <div className="year-summary">
          <div className="year-summary-total">
            <Typography.Text strong className="year-summary-total-number">
              {total}
            </Typography.Text>
            <Typography.Text type="secondary">
              {total === 1 ? "voucher" : "vouchers"}
            </Typography.Text>
          </div>

          {total > 0 && (
            <div className="year-summary-bar" aria-hidden="true">
              {STATUSES.filter(({ key }) => vouchers[key] > 0).map(
                ({ key }) => (
                  <span
                    key={key}
                    className={`year-summary-bar-part year-summary-dot-${key}`}
                    style={{ flexGrow: vouchers[key] }}
                  />
                ),
              )}
            </div>
          )}

          <ul className="year-summary-counts">
            {STATUSES.map(({ key, label, status }) => (
              <li key={key}>
                <Link to={listPath(status)} className="year-summary-count">
                  <span className="year-summary-count-label">
                    <span
                      className={`year-summary-dot year-summary-dot-${key}`}
                      aria-hidden="true"
                    />
                    <Typography.Text type="secondary">{label}</Typography.Text>
                  </span>
                  <Typography.Text strong className="year-summary-number">
                    {vouchers[key]}
                  </Typography.Text>
                </Link>
              </li>
            ))}
          </ul>

          {vouchers.draft > 0 && (
            <Link to={listPath("draft")} className="year-summary-pending">
              <ClockCircleOutlined className="year-summary-pending-icon" />
              <Typography.Text className="year-summary-pending-text">
                {vouchers.draft === 1
                  ? "1 draft is waiting to be posted"
                  : `${vouchers.draft} drafts are waiting to be posted`}
              </Typography.Text>
              <RightOutlined className="year-summary-pending-arrow" />
            </Link>
          )}

          {canCreate && (
            <div className="year-summary-create">
              <Typography.Text type="secondary" className="year-summary-label">
                Create
              </Typography.Text>
              <div className="year-summary-actions">
                {VOUCHER_TYPES.filter((t) => QUICK_TYPES.includes(t.code)).map(
                  (type) => (
                    <Link
                      key={type.code}
                      to={newVoucherPath(type)}
                      className="year-summary-action"
                    >
                      <span
                        className={`year-summary-action-icon home-tone-${type.tone}`}
                        aria-hidden="true"
                      >
                        {type.icon}
                      </span>
                      <span className="year-summary-action-name">
                        {type.name}
                      </span>
                    </Link>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      }
    />
  );
};

export default YearSummary;
