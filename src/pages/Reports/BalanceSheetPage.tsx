import { DatePicker, Typography } from "antd";
import type { FC } from "react";
import PageHeader from "../../components/common/PageHeader.tsx";
import ReportBar, {
  ReportControl,
} from "../../components/report/ReportBar.tsx";
import {
  BalancedBadge,
  Money,
  ReportError,
  ReportTile,
  ReportTiles,
} from "../../components/report/ReportParts.tsx";
import StatementTable from "../../components/report/StatementTable.tsx";
import { PATHS } from "../../routes/paths.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { ledgerSearch } from "../../utils/ledger.ts";
import { useReportPage } from "./useReportPage.ts";
import "./Reports.scss";

/**
 * What the business owns and owes on a date. Assets = liabilities + equity, with
 * the profit so far carried into equity (there are no year-end closing entries).
 */
const BalanceSheetPage: FC = () => {
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("balance-sheet");
  const data = report.data;

  const accountHref =
    data?.scope === "branch"
      ? (accountId: string) =>
          `${PATHS.accountLedger}?${ledgerSearch({ id: accountId, from: null, to: data.asOf, page: 1 })}`
      : undefined;

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Balance sheet"
        description="Assets, liabilities and equity on a date. This year's profit and earlier years' retained earnings are part of equity."
      />

      <ReportBar
        scope={search.scope}
        onScope={(scope) => update({ scope })}
        canAllBranches={canAllBranches}
        onExport={exportCsv}
        exporting={exporting}
        exportDisabled={!data}
      >
        <ReportControl label="As of">
          <DatePicker
            value={search.asOf ? toDayjs(search.asOf) : null}
            placeholder="Today"
            onChange={(day) => update({ asOf: day ? fromDayjs(day) : null })}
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
                  label="Assets"
                  value={<Money value={data.totals.assets} />}
                  hint={`As of ${formatCalendarDate(data.asOf)}`}
                />
                <ReportTile
                  label="Liabilities"
                  value={<Money value={data.liabilities.total} />}
                />
                <ReportTile
                  label="Equity"
                  value={<Money value={data.equity.total} />}
                />
                <ReportTile
                  label="Check"
                  value={<BalancedBadge balanced={data.totals.balanced} />}
                  hint="Assets = liabilities + equity"
                  tone={data.totals.balanced ? "good" : "bad"}
                />
              </>
            )}
          </ReportTiles>

          {data && (
            <>
              <div className="report-sections">
                <StatementTable
                  title="Assets"
                  section={data.assets}
                  scope={data.scope}
                  branches={data.branches}
                  totalLabel="Total assets"
                  accountHref={accountHref}
                />
                <div className="report-stack">
                  <StatementTable
                    title="Liabilities"
                    section={data.liabilities}
                    scope={data.scope}
                    branches={data.branches}
                    totalLabel="Total liabilities"
                    accountHref={accountHref}
                  />
                  <StatementTable
                    title="Equity"
                    section={data.equity}
                    scope={data.scope}
                    branches={data.branches}
                    totalLabel="Total equity"
                    accountHref={accountHref}
                  />
                </div>
              </div>

              <section className="report-result">
                <Typography.Title level={5} className="report-result-label">
                  Liabilities + equity
                </Typography.Title>
                <div className="report-result-figures">
                  <BalancedBadge
                    balanced={data.totals.balanced}
                    label={
                      data.totals.balanced
                        ? "Equals total assets"
                        : `Off by ${data.totals.difference}`
                    }
                  />
                  <Money value={data.totals.liabilitiesAndEquity} strong />
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default BalanceSheetPage;
