import {
  DatePicker,
  Empty,
  Pagination,
  Select,
  Skeleton,
  Tag,
  Typography,
} from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import ListPanel from "../../components/common/ListPanel.tsx";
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
import LedgerRows from "../../components/voucher/LedgerRows.tsx";
import { VOUCHER_TYPES, voucherType } from "../../config/voucherTypes.tsx";
import { useBranch } from "../../context/branch/useBranch.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { useRangePresets } from "../../hooks/useRangePresets.ts";
import type { DayBookVoucher } from "../../interface/report.ts";
import { scrollPageToTop } from "../../utils/scroll.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import { useReportPage } from "./useReportPage.ts";
import "../../components/common/ListPanel.scss";
import "./Reports.scss";

const PAGE_SIZE = 10;

// a cancelled voucher shows twice, as posted and then reversed
const DayBookPage: FC = () => {
  const can = usePermission();
  const { activeBranch } = useBranch();
  const presets = useRangePresets(can("period.view"));
  const { search, update, report, canAllBranches, exporting, exportCsv } =
    useReportPage("day-book", PAGE_SIZE);
  const data = report.data;
  const period = data
    ? data.period.from === data.period.to
      ? formatCalendarDate(data.period.from)
      : `${formatCalendarDate(data.period.from)} – ${formatCalendarDate(data.period.to)}`
    : "";

  const header = (voucher: DayBookVoucher) => {
    const linkable = voucher.branch.id === activeBranch?.id;
    return (
      <div className="daybook-head">
        <div className="daybook-title">
          {linkable ? (
            <Link
              to={`${voucherType(voucher.type).path}/${voucher.voucherId}`}
              className="daybook-number"
            >
              {voucher.number}
            </Link>
          ) : (
            <Typography.Text className="daybook-number">
              {voucher.number}
            </Typography.Text>
          )}
          {voucher.isReversal && (
            <Tag color="orange" className="daybook-tag">
              Reversal
            </Tag>
          )}
        </div>
        <Typography.Text type="secondary" className="daybook-meta">
          {formatCalendarDate(voucher.date)} · {voucher.typeName}
          {data?.scope === "company" ? ` · ${voucher.branch.code}` : ""}
          {voucher.party ? ` · ${voucher.party.name}` : ""}
        </Typography.Text>
        {voucher.narration && (
          <Typography.Text type="secondary" className="daybook-narration">
            {voucher.narration}
          </Typography.Text>
        )}
      </div>
    );
  };

  return (
    <div className="report-page">
      <PageHeader
        eyebrow="Reports"
        title="Day book"
        description="Every posted voucher and the debits and credits it wrote, day by day."
      />

      <ReportBar
        scope={search.scope}
        onScope={(scope) => update({ scope })}
        canAllBranches={canAllBranches}
        onExport={exportCsv}
        exporting={exporting}
        exportDisabled={!data || data.pagination.total === 0}
      >
        <ReportControl label="Period">
          <DatePicker.RangePicker
            value={[
              search.from ? toDayjs(search.from) : null,
              search.to ? toDayjs(search.to) : null,
            ]}
            allowEmpty={[true, true]}
            presets={presets}
            placeholder={["Today", "Today"]}
            onChange={(dates) =>
              update({
                from: dates?.[0] ? fromDayjs(dates[0]) : null,
                to: dates?.[1] ? fromDayjs(dates[1]) : null,
              })
            }
            className="report-range"
          />
        </ReportControl>
        <ReportControl label="Voucher types">
          <Select
            mode="multiple"
            allowClear
            maxTagCount="responsive"
            showSearch={{ optionFilterProp: "label" }}
            placeholder="All types"
            value={search.types}
            onChange={(types) => update({ types })}
            options={VOUCHER_TYPES.map((type) => ({
              value: type.code,
              label: type.plural,
            }))}
            className="report-types"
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
                  label="Vouchers"
                  value={data.pagination.total}
                  hint={period}
                />
                <ReportTile
                  label="Debits"
                  value={<Money value={data.totals.debit} />}
                  hint="Whole period"
                />
                <ReportTile
                  label="Credits"
                  value={<Money value={data.totals.credit} />}
                  hint={<BalancedBadge balanced={data.totals.balanced} />}
                />
              </>
            )}
          </ReportTiles>

          <ListPanel title="Vouchers" count={data?.pagination.total}>
            {!data ? (
              <div className="daybook-list">
                <Skeleton active paragraph={{ rows: 6 }} />
              </div>
            ) : data.vouchers.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={`Nothing posted ${data.period.from === data.period.to ? "on" : "in"} ${period}`}
                className="daybook-empty"
              />
            ) : (
              <div
                className={`daybook-list${report.isFetching ? " daybook-stale" : ""}`}
              >
                {data.vouchers.map((voucher) => (
                  <article
                    key={`${voucher.voucherId}-${voucher.isReversal}`}
                    className={`daybook-voucher${voucher.isReversal ? " daybook-reversal" : ""}`}
                  >
                    {header(voucher)}
                    <LedgerRows
                      rows={voucher.rows}
                      totalDebit={voucher.debit}
                      totalCredit={voucher.credit}
                    />
                  </article>
                ))}
              </div>
            )}
            {data && data.pagination.totalPages > 1 && (
              <Pagination
                className="daybook-pagination"
                current={search.page}
                pageSize={PAGE_SIZE}
                total={data.pagination.total}
                showSizeChanger={false}
                onChange={(page) => {
                  update({ page });
                  scrollPageToTop();
                }}
                showTotal={(count, [from, to]) =>
                  `${from}–${to} of ${count} vouchers`
                }
              />
            )}
          </ListPanel>
        </>
      )}
    </div>
  );
};

export default DayBookPage;
