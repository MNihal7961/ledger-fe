import { Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import type { Dashboard } from "../../../interface/report.ts";
import { ledgerPath } from "../../../routes/paths.ts";
import { formatAmount } from "../../../utils/money.ts";
import { toSignedMinor } from "../../../utils/voucherMath.ts";
import ChartCard from "./ChartCard.tsx";
import { CHART_COLORS } from "./chartTheme.ts";
import "./TopCustomers.scss";

interface TopCustomersProps {
  customers: Dashboard["topCustomers"];
  currency: string;
  yearLabel: string;
}

/** The five customers billed the most this year, as ranked bars. */
const TopCustomers: FC<TopCustomersProps> = ({
  customers,
  currency,
  yearLabel,
}) => {
  const largest = customers.reduce((max, c) => {
    const value = toSignedMinor(c.amount) ?? 0n;
    return value > max ? value : max;
  }, 0n);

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
          <ol className="top-customers">
            {customers.map(({ party, amount }) => {
              const value = toSignedMinor(amount) ?? 0n;
              // Bar length only: a share of the largest, as a whole percent.
              const width =
                largest > 0n ? Number((value * 1000n) / largest) / 10 : 0;
              return (
                <li key={party.id} className="top-customers-row">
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
                  <div className="top-customers-track" aria-hidden="true">
                    <div
                      className="top-customers-bar"
                      style={{
                        width: `${Math.max(width, 1)}%`,
                        background: CHART_COLORS.moneyIn,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )
      }
    />
  );
};

export default TopCustomers;
