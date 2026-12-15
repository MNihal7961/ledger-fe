import { Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import type { Dashboard } from "../../../interface/report.ts";
import { ledgerPath } from "../../../routes/paths.ts";
import { formatAmount } from "../../../utils/money.ts";
import { fromMinor, toSignedMinor } from "../../../utils/voucherMath.ts";
import ChartCard from "./ChartCard.tsx";
import { CHART_COLORS } from "./chartTheme.ts";
import "./TopCustomers.scss";

interface TopCustomersProps {
  customers: Dashboard["topCustomers"];
  currency: string;
  yearLabel: string;
}

// the five customers billed the most this year
const TopCustomers: FC<TopCustomersProps> = ({
  customers,
  currency,
  yearLabel,
}) => {
  const largest = customers.reduce((max, c) => {
    const value = toSignedMinor(c.amount) ?? 0n;
    return value > max ? value : max;
  }, 0n);
  const total = customers.reduce(
    (sum, c) => sum + (toSignedMinor(c.amount) ?? 0n),
    0n,
  );

  return (
    <ChartCard
      title="Top customers"
      subtitle={`Billed in ${yearLabel}, incl. VAT (${currency})`}
      chart={
        customers.length === 0 ? (
          <div className="top-customers-empty">
            <Typography.Text type="secondary">
              No invoices posted this year yet.
            </Typography.Text>
          </div>
        ) : (
          <div className="top-customers-panel">
            <ol className="top-customers">
              {customers.map(({ party, amount }, index) => {
                const value = toSignedMinor(amount) ?? 0n;
                // bar length only, a share of the largest as a whole percent
                const width =
                  largest > 0n ? Number((value * 1000n) / largest) / 10 : 0;
                return (
                  <li key={party.id} className="top-customers-row">
                    <span
                      className={
                        index === 0
                          ? "top-customers-rank top-customers-rank-first"
                          : "top-customers-rank"
                      }
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <div className="top-customers-main">
                      <div className="top-customers-label">
                        <Link
                          to={ledgerPath("customer", party.id)}
                          className="top-customers-name"
                        >
                          {party.name}
                        </Link>
                        <Typography.Text className="top-customers-amount">
                          {formatAmount(amount)}
                        </Typography.Text>
                      </div>
                      <div className="top-customers-meta">
                        <Typography.Text
                          type="secondary"
                          className="top-customers-code"
                        >
                          {party.code}
                        </Typography.Text>
                        <div className="top-customers-track" aria-hidden="true">
                          <div
                            className="top-customers-bar"
                            style={{
                              width: `${Math.max(width, 1)}%`,
                              background: CHART_COLORS.moneyIn,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            {customers.length > 1 && (
              <div className="top-customers-total">
                <Typography.Text type="secondary">
                  Top {customers.length} combined
                </Typography.Text>
                <div className="top-customers-total-amount">
                  <Typography.Text strong className="top-customers-amount">
                    {formatAmount(fromMinor(total))}
                  </Typography.Text>
                  <Typography.Text type="secondary">{currency}</Typography.Text>
                </div>
              </div>
            )}
          </div>
        )
      }
    />
  );
};

export default TopCustomers;
