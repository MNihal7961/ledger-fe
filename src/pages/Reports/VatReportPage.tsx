import {
  Alert,
  DatePicker,
  Table,
  Typography,
  type TableColumnsType,
} from "antd";
import type { FC } from "react";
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
import { usePermission } from "../../hooks/usePermission.ts";
import { useRangePresets } from "../../hooks/useRangePresets.ts";
import type { VatReport } from "../../interface/report.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { formatAmount } from "../../utils/money.ts";
import { useReportPage } from "./useReportPage.ts";
import "../../components/common/ListPanel.scss";
import "./Reports.scss";

type RateRow = VatReport["byRate"][number];

const isZero = (amount: string) => !/[1-9]/.test(amount);

/**
 * VAT for a period: output VAT on sales less input VAT on purchases, by rate
 * from the invoices and notes, and the net from the VAT accounts.
 */
const VatReportPage: FC = () => {
  const can = usePermission();
  const presets = useRangePresets(can("period.view"));
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("vat");
  const data = report.data;
  const payable = data?.ledger.result === "payable";

  const columns: TableColumnsType<RateRow> = [
    {
      title: "Rate",
      key: "rate",
      fixed: "left",
      render: (_, row) => (
        <div className="list-cell-main">
          <Typography.Text strong>{row.rate}%</Typography.Text>
          <Typography.Text type="secondary" className="list-cell-sub">
            {row.taxCode}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Sales (net)",
      key: "salesNet",
      align: "right",
      render: (_, row) => <Money value={row.sales.net} dashZero />,
    },
    {
      title: "Output VAT",
      key: "outputVat",
      align: "right",
      render: (_, row) => <Money value={row.sales.vat} dashZero />,
    },
    {
      title: "Purchases (net)",
      key: "purchasesNet",
      align: "right",
      render: (_, row) => <Money value={row.purchases.net} dashZero />,
    },
    {
      title: "Input VAT",
      key: "inputVat",
      align: "right",
      render: (_, row) => <Money value={row.purchases.vat} dashZero />,
    },
  ];

  const adjusted =
    data &&
    (!isZero(data.adjustments.outputVat) || !isZero(data.adjustments.inputVat));

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="VAT report"
        description="Output VAT on sales less input VAT on purchases. Credit and debit notes reduce them; cancelled vouchers are left out."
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
                  label="Output VAT"
                  value={<Money value={data.ledger.outputVat} />}
                  hint={`On sales of ${formatAmount(data.totals.salesNet)}`}
                />
                <ReportTile
                  label="Input VAT"
                  value={<Money value={data.ledger.inputVat} />}
                  hint={`On purchases of ${formatAmount(data.totals.purchasesNet)}`}
                />
                <ReportTile
                  label={payable ? "VAT payable" : "VAT refundable"}
                  value={
                    <Money value={data.ledger.netPayable.replace(/^-/, "")} />
                  }
                  hint={`${formatCalendarDate(data.period.from)} – ${formatCalendarDate(data.period.to)}`}
                  tone={payable ? undefined : "good"}
                />
              </>
            )}
          </ReportTiles>

          {adjusted && (
            <Alert
              type="info"
              showIcon
              title="Journals posted to the VAT accounts"
              description={`The VAT accounts differ from the invoices and notes by ${formatAmount(data.adjustments.outputVat)} output and ${formatAmount(data.adjustments.inputVat)} input. The totals above use the accounts.`}
            />
          )}

          <ListPanel title="By rate" count={data?.byRate.length}>
            <Table<RateRow>
              rowKey="taxCode"
              columns={columns}
              dataSource={data?.byRate}
              loading={
                report.isPending ||
                (report.isFetching && report.isPlaceholderData)
              }
              pagination={false}
              size="middle"
              scroll={{ x: "max-content" }}
              className="report-table"
              locale={{ emptyText: "No invoices or notes in this period" }}
              summary={() =>
                data && data.byRate.length > 0 ? (
                  <Table.Summary.Row className="report-total">
                    <Table.Summary.Cell index={0}>
                      <Typography.Text strong>Total</Typography.Text>
                    </Table.Summary.Cell>
                    {[
                      data.totals.salesNet,
                      data.totals.outputVat,
                      data.totals.purchasesNet,
                      data.totals.inputVat,
                    ].map((value, index) => (
                      <Table.Summary.Cell
                        key={index}
                        index={index + 1}
                        align="right"
                      >
                        <Money value={value} strong />
                      </Table.Summary.Cell>
                    ))}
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

export default VatReportPage;
