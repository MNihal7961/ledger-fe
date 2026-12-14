import { RightOutlined } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import {
  BalancedBadge,
  Money,
  ReportTile,
  ReportTiles,
} from "../../components/report/ReportParts.tsx";
import { REPORT_GROUPS } from "../../config/reports.tsx";
import { useBranch } from "../../context/branch/useBranch.ts";
import { useReportQuery } from "../../hooks/api/useReportApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { PATHS } from "../../routes/paths.ts";
import { formatAmount } from "../../utils/money.ts";
import "./Reports.scss";

/**
 * Reports: this branch's headline figures for the financial year so far, then
 * every report, grouped.
 */
const ReportsPage: FC = () => {
  const can = usePermission();
  const { activeBranch } = useBranch();
  const profit = useReportQuery("profit-and-loss", {});
  const ageing = useReportQuery("party-ageing", { partyType: "customer" });
  const vat = useReportQuery("vat", {});
  const trial = useReportQuery("trial-balance", {});
  const loading = !profit.data && !ageing.data && !vat.data && !trial.data;

  const overdue = ageing.data?.totals.buckets["90+"] ?? "0.00";

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Reports"
        description={`${activeBranch?.name ?? "This branch"}, this financial year so far. Every figure is totalled on the server from the posted vouchers.${can("report.view", "global") ? " Each report can also show all branches together." : ""}`}
      />

      <ReportTiles loading={loading}>
        <Link to={PATHS.profitAndLoss} className="report-tile-link">
          <ReportTile
            label={
              profit.data?.netProfit.result === "loss"
                ? "Net loss"
                : "Net profit"
            }
            value={
              profit.data ? (
                <Money value={profit.data.netProfit.amount.replace(/^-/, "")} />
              ) : (
                "…"
              )
            }
            hint={
              profit.data
                ? `Income ${formatAmount(profit.data.income.total)}`
                : ""
            }
            tone={profit.data?.netProfit.result === "loss" ? "bad" : "good"}
          />
        </Link>
        <Link to={PATHS.partyAgeing} className="report-tile-link">
          <ReportTile
            label="Customers owe"
            value={
              ageing.data ? <Money value={ageing.data.totals.balance} /> : "…"
            }
            hint={
              /[1-9]/.test(overdue)
                ? `${formatAmount(overdue)} over 90 days`
                : "Nothing over 90 days"
            }
            tone={/[1-9]/.test(overdue) ? "bad" : undefined}
          />
        </Link>
        <Link to={PATHS.vatReport} className="report-tile-link">
          <ReportTile
            label={
              vat.data?.ledger.result === "refundable"
                ? "VAT refundable"
                : "VAT payable"
            }
            value={
              vat.data ? (
                <Money value={vat.data.ledger.netPayable.replace(/^-/, "")} />
              ) : (
                "…"
              )
            }
            hint="Output less input VAT"
          />
        </Link>
        <Link to={PATHS.trialBalance} className="report-tile-link">
          <ReportTile
            label="Trial balance"
            value={
              trial.data ? (
                <BalancedBadge balanced={trial.data.totals.balanced} />
              ) : (
                "…"
              )
            }
            hint={
              trial.data
                ? `Debits ${formatAmount(trial.data.totals.debit)} = credits`
                : ""
            }
            tone={trial.data?.totals.balanced === false ? "bad" : "good"}
          />
        </Link>
      </ReportTiles>

      {REPORT_GROUPS.map((group) => (
        <section key={group.title} className="report-group">
          <Typography.Title level={5} className="report-group-title">
            {group.title}
          </Typography.Title>
          <div className="report-links">
            {group.reports.map((link) => (
              <Link key={link.path} to={link.path} className="report-link">
                <span className="report-link-icon" aria-hidden="true">
                  {link.icon}
                </span>
                <span className="report-link-text">
                  <Typography.Text strong>{link.title}</Typography.Text>
                  <Typography.Text
                    type="secondary"
                    className="report-link-description"
                  >
                    {link.description}
                  </Typography.Text>
                </span>
                <RightOutlined className="report-link-arrow" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default ReportsPage;
