import { DatePicker, Typography } from "antd";
import type { FC } from "react";
import PageHeader from "../../components/common/PageHeader.tsx";
import ReportBar, {
  ReportControl,
} from "../../components/report/ReportBar.tsx";
import {
  Money,
  ReportError,
  ReportTile,
  ReportTiles,
} from "../../components/report/ReportParts.tsx";
import StatementTable from "../../components/report/StatementTable.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import { useRangePresets } from "../../hooks/useRangePresets.ts";
import { PATHS } from "../../routes/paths.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { ledgerSearch } from "../../utils/ledger.ts";
import { branchAmount } from "../../utils/reports.ts";
import { useReportPage } from "./useReportPage.ts";
import "./Reports.scss";

/** Income less expenses for a period: the profit or loss. */
const ProfitLossPage: FC = () => {
  const can = usePermission();
  const presets = useRangePresets(can("period.view"));
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("profit-and-loss");
  const data = report.data;
  const profit = data?.netProfit.result === "profit";

  const accountHref =
    data?.scope === "branch"
      ? (accountId: string) =>
          `${PATHS.accountLedger}?${ledgerSearch({ id: accountId, from: data.period.from, to: data.period.to, page: 1 })}`
      : undefined;

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Profit & loss"
        description="Income less expenses for the period. Sales returns reduce income; purchase returns reduce expenses."
      />

      <ReportBar
        scope={search.scope}
        onScope={(scope) => update({ scope })}
        canAllBranches={canAllBranches}
        onExport={exportCsv}
        exporting={exporting}
        exportDisabled={!data}
      >
        <ReportControl label="Period">
          <DatePicker.RangePicker
            value={[
              search.from ? toDayjs(search.from) : null,
              search.to ? toDayjs(search.to) : null,
            ]}
            allowEmpty={[true, true]}
            presets={presets}
            placeholder={["Start of the year", "Today"]}
            onChange={(dates) =>
              update({
                from: dates?.[0] ? fromDayjs(dates[0]) : null,
                to: dates?.[1] ? fromDayjs(dates[1]) : null,
              })
            }
            className="report-range"
          />
        </ReportControl>
      </ReportBar>

      {report.isError ? (
        <ReportError error={report.error} onRetry={() => report.refetch()} />
      ) : (
        <>
          <ReportTiles loading={!data}>
            {data && (
              <>
                <ReportTile
                  label="Income"
                  value={<Money value={data.income.total} />}
                  hint={`${formatCalendarDate(data.period.from)} – ${formatCalendarDate(data.period.to)}`}
                />
                <ReportTile
                  label="Expenses"
                  value={<Money value={data.expenses.total} />}
                  hint={`${data.expenses.rows.length} accounts`}
                />
                <ReportTile
                  label={profit ? "Net profit" : "Net loss"}
                  value={
                    <Money value={data.netProfit.amount.replace(/^-/, "")} />
                  }
                  hint={
                    data.scope === "company"
                      ? `All branches: ${data.branches.map((b) => b.code).join(", ")}`
                      : `${data.branches[0]?.name ?? ""} branch`
                  }
                  tone={profit ? "good" : "bad"}
                />
              </>
            )}
          </ReportTiles>

          {data && (
            <>
              <div className="report-sections">
                <StatementTable
                  title="Income"
                  section={data.income}
                  scope={data.scope}
                  branches={data.branches}
                  totalLabel="Total income"
                  accountHref={accountHref}
                />
                <StatementTable
                  title="Expenses"
                  section={data.expenses}
                  scope={data.scope}
                  branches={data.branches}
                  totalLabel="Total expenses"
                  accountHref={accountHref}
                />
              </div>

              <section className="report-result" aria-live="polite">
                <Typography.Title level={5} className="report-result-label">
                  {profit ? "Net profit" : "Net loss"}
                </Typography.Title>
                <div className="report-result-figures">
                  {data.scope === "company" &&
                    data.branches.map((branch) => (
                      <span key={branch.id} className="report-result-branch">
                        <Typography.Text type="secondary">
                          {branch.code}
                        </Typography.Text>
                        <Money
                          value={branchAmount(
                            data.netProfit.byBranch,
                            branch.id,
                          )}
                        />
                      </span>
                    ))}
                  <Money value={data.netProfit.amount} strong />
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default ProfitLossPage;
