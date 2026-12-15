import {
  BankOutlined,
  FallOutlined,
  LineChartOutlined,
  RiseOutlined,
} from "@ant-design/icons";
import { Alert, Button, Skeleton } from "antd";
import type { FC } from "react";
import { useReportQuery } from "../../../hooks/api/useReportApi.ts";
import type { ReportScope } from "../../../interface/report.ts";
import { formatCalendarDate } from "../../../utils/calendarDate.ts";
import {
  hasActivity,
  monthLabel,
  monthOnMonth,
  monthSeries,
} from "../../../utils/dashboard.ts";
import { formatAmount } from "../../../utils/money.ts";
import { toSignedMinor } from "../../../utils/voucherMath.ts";
import AgeingPanel from "./AgeingPanel.tsx";
import { CHART_COLORS } from "./chartTheme.ts";
import KpiTile from "./KpiTile.tsx";
import MonthlyBarsChart from "./MonthlyBarsChart.tsx";
import RecentVouchers from "./RecentVouchers.tsx";
import TopCustomers from "./TopCustomers.tsx";
import YearSummary from "./YearSummary.tsx";
import "./FinanceDashboard.scss";

interface FinanceDashboardProps {
  scope: ReportScope;
  branchName: string;
  canViewVouchers: boolean;
  canCreate: boolean;
}

/** The figures: KPI tiles, monthly charts, balances by age, customers and vouchers. */
const FinanceDashboard: FC<FinanceDashboardProps> = ({
  scope,
  branchName,
  canViewVouchers,
  canCreate,
}) => {
  const { data, isPending, isError, isFetching, refetch } = useReportQuery(
    "dashboard",
    scope === "company" ? { scope } : {},
  );

  if (isPending) {
    return (
      <div className="finance-dashboard" aria-busy="true">
        <div className="finance-dashboard-kpis">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="finance-dashboard-skeleton">
              <Skeleton active paragraph={{ rows: 2 }} />
            </div>
          ))}
        </div>
        <div className="finance-dashboard-skeleton finance-dashboard-skeleton-tall">
          <Skeleton active paragraph={{ rows: 7 }} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert
        type="error"
        showIcon
        title="Couldn't load the dashboard figures"
        description="Check your connection and try again."
        action={
          <Button size="small" onClick={() => void refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  const { months, summary, currency } = data;
  const series = monthSeries(months);
  const empty = !hasActivity(months);
  const yearLabel = data.financialYear.code
    ? `FY ${data.financialYear.code}`
    : "this year";
  const asOfLabel = `as of ${formatCalendarDate(data.asOf)}`;
  const previous = months[months.length - 2];
  const previousLabel = previous ? monthLabel(previous.month, "long") : "";
  const net = toSignedMinor(summary.netProfit) ?? 0n;

  return (
    // Old figures stay on screen, dimmed, while a new scope loads.
    <div
      className={
        isFetching
          ? "finance-dashboard finance-dashboard-refreshing"
          : "finance-dashboard"
      }
    >
      <div className="finance-dashboard-kpis">
        <KpiTile
          label="Income"
          icon={<RiseOutlined />}
          value={formatAmount(summary.income)}
          currency={currency}
          hint={`${yearLabel} to date`}
          change={{
            ...monthOnMonth(months, "income"),
            direction: "up-good",
            previousLabel,
          }}
          trend={series.map((m) => m.income)}
          trendLabel="Income over the last 12 months"
        />
        <KpiTile
          label="Expenses"
          icon={<FallOutlined />}
          value={formatAmount(summary.expenses)}
          currency={currency}
          hint={`${yearLabel} to date`}
          change={{
            ...monthOnMonth(months, "expenses"),
            direction: "up-bad",
            previousLabel,
          }}
          trend={series.map((m) => m.expenses)}
          trendLabel="Expenses over the last 12 months"
        />
        <KpiTile
          label={net < 0n ? "Net loss" : "Net profit"}
          icon={<LineChartOutlined />}
          value={formatAmount(summary.netProfit)}
          currency={currency}
          hint={`Income less expenses, ${yearLabel}`}
          change={{
            ...monthOnMonth(months, "netProfit"),
            direction: "up-good",
            previousLabel,
          }}
          trend={series.map((m) => m.netProfit)}
          trendLabel="Net profit over the last 12 months"
        />
        <KpiTile
          label="Cash and bank"
          icon={<BankOutlined />}
          value={formatAmount(summary.cashAndBank)}
          currency={currency}
          hint={`Balance ${asOfLabel}`}
          change={{
            ...monthOnMonth(months, "cashBalance"),
            direction: "up-good",
            previousLabel,
          }}
          trend={series.map((m) => m.cashBalance)}
          trendLabel="Month-end cash and bank over the last 12 months"
        />
      </div>

      <div className="finance-dashboard-row">
        <MonthlyBarsChart
          title="Income and expenses"
          subtitle={`Last 12 months, ${currency}`}
          currency={currency}
          data={series}
          empty={empty}
          series={[
            { key: "income", label: "Income", color: CHART_COLORS.moneyIn },
            {
              key: "expenses",
              label: "Expenses",
              color: CHART_COLORS.moneyOut,
            },
          ]}
          summary={{ key: "netProfit", label: "Net profit", color: "" }}
        />
        <AgeingPanel
          receivables={data.receivablesAgeing}
          payables={data.payablesAgeing}
          currency={currency}
          asOfLabel={asOfLabel}
        />
      </div>

      <div className="finance-dashboard-row">
        <MonthlyBarsChart
          title="Cash flow"
          subtitle={`Money in and out of cash and bank, ${currency}`}
          currency={currency}
          data={series}
          empty={empty}
          series={[
            { key: "cashIn", label: "Money in", color: CHART_COLORS.moneyIn },
            {
              key: "cashOut",
              label: "Money out",
              color: CHART_COLORS.moneyOut,
            },
          ]}
          summary={{
            key: "cashBalance",
            label: "Month-end balance",
            color: "",
          }}
        />
        <TopCustomers
          customers={data.topCustomers}
          currency={currency}
          yearLabel={yearLabel}
        />
      </div>

      <div className="finance-dashboard-row">
        {canViewVouchers && <RecentVouchers branchName={branchName} />}
        <YearSummary
          vouchers={data.vouchers}
          yearLabel={`${yearLabel} to date`}
          from={data.financialYear.from}
          to={data.asOf}
          canCreate={canCreate}
        />
      </div>
    </div>
  );
};

export default FinanceDashboard;
