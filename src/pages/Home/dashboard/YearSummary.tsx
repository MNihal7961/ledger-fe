import { PlusOutlined } from "@ant-design/icons";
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
  /** The counts cover this period, so the links open the list on it. */
  from: string;
  to: string;
  canCreate: boolean;
}

/** How many vouchers this year by status, and shortcuts to start new ones. */
const YearSummary: FC<YearSummaryProps> = ({
  vouchers,
  yearLabel,
  from,
  to,
  canCreate,
}) => (
  <ChartCard
    title="Vouchers"
    subtitle={yearLabel}
    chart={
      <div className="year-summary">
        <ul className="year-summary-counts">
          {STATUSES.map(({ key, label, status }) => (
            <li key={key}>
              <Link
                to={`${PATHS.vouchers}?status=${status}&from=${from}&to=${to}`}
                className="year-summary-count"
              >
                <span
                  className={`year-summary-dot year-summary-dot-${key}`}
                  aria-hidden="true"
                />
                <Typography.Text type="secondary">{label}</Typography.Text>
                <Typography.Text strong className="year-summary-number">
                  {vouchers[key]}
                </Typography.Text>
              </Link>
            </li>
          ))}
        </ul>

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
                    <PlusOutlined />
                    {type.name}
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

export default YearSummary;
