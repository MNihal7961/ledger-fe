import {
  DatePicker,
  Segmented,
  Table,
  Typography,
  type TableColumnsType,
} from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import ListPanel from "../../components/common/ListPanel.tsx";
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
import type {
  AgeingBucket,
  AgeingFigures,
  PartyAgeing,
} from "../../interface/report.ts";
import { ledgerPath } from "../../routes/paths.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { fromMinor, toSignedMinor } from "../../utils/voucherMath.ts";
import { useReportPage } from "./useReportPage.ts";
import "../../components/common/ListPanel.scss";
import "./Reports.scss";

type AgeingRow = PartyAgeing["parties"][number];

const BUCKET_LABEL: Record<AgeingBucket, string> = {
  "0-30": "0–30 days",
  "31-60": "31–60 days",
  "61-90": "61–90 days",
  "90+": "Over 90 days",
};
const BUCKETS: AgeingBucket[] = ["0-30", "31-60", "61-90", "90+"];

/**
 * What each customer owes (or each supplier is owed), split by how long it has
 * been open. Payments settle the oldest amounts first.
 */
const PartyAgeingPage: FC = () => {
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("party-ageing");
  const data = report.data;
  const customers = search.partyType === "customer";

  const figureColumns = (
    figures: (row: AgeingRow) => AgeingFigures,
  ): TableColumnsType<AgeingRow> => [
    ...BUCKETS.map((bucket) => ({
      title: BUCKET_LABEL[bucket],
      key: bucket,
      align: "right" as const,
      render: (_: unknown, row: AgeingRow) => (
        <span className={bucket === "90+" ? "ageing-overdue" : undefined}>
          <Money value={figures(row).buckets[bucket]} dashZero />
        </span>
      ),
    })),
    {
      title: customers ? "Advances" : "Paid ahead",
      key: "unapplied",
      align: "right",
      render: (_, row) => <Money value={figures(row).unapplied} dashZero />,
    },
    {
      title: "Balance",
      key: "balance",
      align: "right",
      render: (_, row) => <Money value={figures(row).balance} strong />,
    },
  ];

  const columns: TableColumnsType<AgeingRow> = [
    {
      title: customers ? "Customer" : "Supplier",
      key: "party",
      fixed: "left",
      render: (_, row) => (
        <div className="list-cell-main">
          {data?.scope === "branch" ? (
            <Link to={ledgerPath(search.partyType, row.party.id)}>
              {row.party.name}
            </Link>
          ) : (
            <Typography.Text>{row.party.name}</Typography.Text>
          )}
          <Typography.Text type="secondary" className="list-cell-sub">
            {row.party.code}
          </Typography.Text>
        </div>
      ),
    },
    ...figureColumns((row) => row),
  ];

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Party ageing"
        description="Open balances by age: how long each amount has been waiting. Payments and credit notes settle the oldest amounts first."
      />

      <ReportBar
        scope={search.scope}
        onScope={(scope) => update({ scope })}
        canAllBranches={canAllBranches}
        onExport={exportCsv}
        exporting={exporting}
        exportDisabled={!data}
      >
        <ReportControl label="Parties">
          <Segmented
            value={search.partyType}
            onChange={(partyType) =>
              update({ partyType: partyType as "customer" | "supplier" })
            }
            options={[
              { value: "customer", label: "Customers" },
              { value: "supplier", label: "Suppliers" },
            ]}
          />
        </ReportControl>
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
                  label={customers ? "Receivable" : "Payable"}
                  value={<Money value={data.totals.balance} />}
                  hint={`As of ${formatCalendarDate(data.asOf)}`}
                />
                <ReportTile
                  label="Current (0–30 days)"
                  value={<Money value={data.totals.buckets["0-30"]} />}
                />
                <ReportTile
                  label="31–90 days"
                  value={
                    <Money
                      value={fromMinor(
                        (toSignedMinor(data.totals.buckets["31-60"]) ?? 0n) +
                          (toSignedMinor(data.totals.buckets["61-90"]) ?? 0n),
                      )}
                    />
                  }
                />
                <ReportTile
                  label="Over 90 days"
                  value={<Money value={data.totals.buckets["90+"]} />}
                  tone={
                    /[1-9]/.test(data.totals.buckets["90+"]) ? "bad" : undefined
                  }
                />
              </>
            )}
          </ReportTiles>

          <ListPanel
            title={customers ? "Customers" : "Suppliers"}
            count={data?.parties.length}
          >
            <Table<AgeingRow>
              rowKey={(row) => row.party.id}
              columns={columns}
              dataSource={data?.parties}
              loading={
                report.isPending ||
                (report.isFetching && report.isPlaceholderData)
              }
              pagination={false}
              size="middle"
              scroll={{ x: "max-content" }}
              className="report-table"
              locale={{
                emptyText: customers
                  ? "No customer owes anything"
                  : "Nothing owed to suppliers",
              }}
              summary={() =>
                data && data.parties.length > 0 ? (
                  <Table.Summary.Row className="report-total">
                    <Table.Summary.Cell index={0}>
                      <Typography.Text strong>Total</Typography.Text>
                    </Table.Summary.Cell>
                    {[...BUCKETS, "unapplied" as const].map((key, index) => (
                      <Table.Summary.Cell
                        key={key}
                        index={index + 1}
                        align="right"
                      >
                        <Money
                          value={
                            key === "unapplied"
                              ? data.totals.unapplied
                              : data.totals.buckets[key]
                          }
                          strong
                          dashZero
                        />
                      </Table.Summary.Cell>
                    ))}
                    <Table.Summary.Cell index={6} align="right">
                      <Money value={data.totals.balance} strong />
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                ) : null
              }
            />
          </ListPanel>
        </>
      )}
    </div>
  );
};

export default PartyAgeingPage;
