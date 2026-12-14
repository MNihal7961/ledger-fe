import { DatePicker, Table, Typography, type TableColumnsType } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import ReportBar, {
  ReportControl,
} from "../../components/report/ReportBar.tsx";
import {
  BalancedBadge,
  BalanceMoney,
  Money,
  ReportError,
  ReportTile,
  ReportTiles,
} from "../../components/report/ReportParts.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import { useRangePresets } from "../../hooks/useRangePresets.ts";
import type { TrialBalanceRow } from "../../interface/report.ts";
import { PATHS } from "../../routes/paths.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { ledgerSearch } from "../../utils/ledger.ts";
import { useReportPage } from "./useReportPage.ts";
import "../../components/common/ListPanel.scss";
import "./Reports.scss";

const GROUP_LABEL: Record<string, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  income: "Income",
  expense: "Expense",
};

/**
 * Every account's opening balance, movement and closing balance for a period,
 * and the proof that total debits equal total credits.
 */
const TrialBalancePage: FC = () => {
  const can = usePermission();
  const presets = useRangePresets(can("period.view"));
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("trial-balance");
  const data = report.data;
  const perBranch = data?.scope === "company" ? data.branches : [];

  const ledgerHref = (accountId: string) =>
    `${PATHS.accountLedger}?${ledgerSearch({ id: accountId, from: search.from, to: search.to, page: 1 })}`;

  const columns: TableColumnsType<TrialBalanceRow> = [
    {
      title: "Account",
      key: "account",
      fixed: "left",
      render: (_, row) => (
        <div className="list-cell-main">
          {data?.scope === "branch" ? (
            <Link to={ledgerHref(row.account.id)}>{row.account.name}</Link>
          ) : (
            <Typography.Text>{row.account.name}</Typography.Text>
          )}
          <Typography.Text type="secondary" className="list-cell-sub">
            {row.account.code} ·{" "}
            {GROUP_LABEL[row.account.group] ?? row.account.group}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Opening",
      key: "opening",
      align: "right",
      render: (_, row) => <BalanceMoney balance={row.opening} />,
    },
    {
      title: "Debit",
      key: "debit",
      align: "right",
      render: (_, row) => <Money value={row.debit} dashZero />,
    },
    {
      title: "Credit",
      key: "credit",
      align: "right",
      render: (_, row) => <Money value={row.credit} dashZero />,
    },
    ...perBranch.map((branch) => ({
      title: `${branch.code} closing`,
      key: branch.id,
      align: "right" as const,
      render: (_: unknown, row: TrialBalanceRow) => {
        const figure = row.byBranch?.find((b) => b.branchId === branch.id);
        return figure ? (
          <BalanceMoney balance={figure.amount} />
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        );
      },
    })),
    {
      title: "Closing Dr",
      key: "closingDebit",
      align: "right",
      render: (_, row) => <Money value={row.closingDebit} dashZero />,
    },
    {
      title: "Closing Cr",
      key: "closingCredit",
      align: "right",
      render: (_, row) => <Money value={row.closingCredit} dashZero />,
    },
  ];

  const range = [
    search.from ? toDayjs(search.from) : null,
    search.to ? toDayjs(search.to) : null,
  ] as const;

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Trial balance"
        description="Every account's balance from the posted vouchers. Total debits always equal total credits: that's the proof the books balance."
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
            value={[range[0], range[1]]}
            allowEmpty={[true, true]}
            presets={presets}
            placeholder={["From the start", "Today"]}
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
                  label="Total debits"
                  value={<Money value={data.totals.debit} />}
                  hint={
                    data.period.from
                      ? `${formatCalendarDate(data.period.from)} – ${formatCalendarDate(data.period.to)}`
                      : `Up to ${formatCalendarDate(data.period.to)}`
                  }
                />
                <ReportTile
                  label="Total credits"
                  value={<Money value={data.totals.credit} />}
                  hint={`${data.rows.length} accounts`}
                />
                <ReportTile
                  label="Check"
                  value={<BalancedBadge balanced={data.totals.balanced} />}
                  hint={
                    data.scope === "company"
                      ? `All branches: ${data.branches.map((b) => b.code).join(", ")}`
                      : `${data.branches[0]?.name ?? ""} branch`
                  }
                  tone={data.totals.balanced ? "good" : "bad"}
                />
              </>
            )}
          </ReportTiles>

          <ListPanel title="Accounts" count={data?.rows.length}>
            <Table<TrialBalanceRow>
              rowKey={(row) => row.account.id}
              columns={columns}
              dataSource={data?.rows}
              loading={
                report.isPending ||
                (report.isFetching && report.isPlaceholderData)
              }
              pagination={false}
              size="middle"
              scroll={{ x: "max-content" }}
              className="report-table"
              locale={{ emptyText: "No postings in this period" }}
              summary={() =>
                data && (
                  <Table.Summary fixed="bottom">
                    <Table.Summary.Row className="report-total">
                      <Table.Summary.Cell index={0}>
                        <Typography.Text strong>Total</Typography.Text>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={1} />
                      <Table.Summary.Cell index={2} align="right">
                        <Money value={data.totals.debit} strong />
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={3} align="right">
                        <Money value={data.totals.credit} strong />
                      </Table.Summary.Cell>
                      {perBranch.map((branch, index) => (
                        <Table.Summary.Cell key={branch.id} index={4 + index} />
                      ))}
                      <Table.Summary.Cell
                        index={4 + perBranch.length}
                        align="right"
                      >
                        <Money value={data.totals.closingDebit} strong />
                      </Table.Summary.Cell>
                      <Table.Summary.Cell
                        index={5 + perBranch.length}
                        align="right"
                      >
                        <Money value={data.totals.closingCredit} strong />
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )
              }
            />
          </ListPanel>
        </>
      )}
    </div>
  );
};

export default TrialBalancePage;
