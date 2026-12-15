import { DownloadOutlined } from "@ant-design/icons";
import {
  Button,
  DatePicker,
  Empty,
  Pagination,
  Result,
  Select,
  Skeleton,
  Table,
  Tag,
  Typography,
  type SelectProps,
  type TableColumnsType,
} from "antd";
import type { Dayjs } from "dayjs";
import { useMemo, type FC, type ReactNode } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import { voucherType } from "../../config/voucherTypes.tsx";
import {
  useAccountLedgerQuery,
  usePartyLedgerQuery,
} from "../../hooks/api/useLedgerApi.ts";
import {
  useAccountsQuery,
  usePartiesQuery,
} from "../../hooks/api/useMasterApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { useRangePresets } from "../../hooks/useRangePresets.ts";
import { useDownloadMutation } from "../../hooks/api/useReportApi.ts";
import { exportStatement } from "../../services/report.service.ts";
import type {
  Balance,
  LedgerQuery,
  LedgerRow,
  LedgerStatement,
} from "../../interface/ledger.ts";
import type { AccountGroup } from "../../interface/master.ts";
import type { CalendarDate } from "../../interface/period.ts";
import { ledgerPath, type LedgerKind } from "../../routes/paths.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../utils/calendarDate.ts";
import {
  balanceLabel,
  ledgerSearch,
  readLedgerSearch,
  type LedgerSearch,
} from "../../utils/ledger.ts";
import { formatAmount } from "../../utils/money.ts";
import "../../components/common/ListPanel.scss";
import "./Ledgers.scss";

const PAGE_SIZE = 20;

const COPY: Record<
  LedgerKind,
  { title: string; description: string; noun: string; empty: string }
> = {
  account: {
    title: "Account ledger",
    description:
      "Every posting to one account, with the balance after each one.",
    noun: "account",
    empty: "Pick an account to see its postings and balance.",
  },
  customer: {
    title: "Customer ledger",
    description: "What a customer was invoiced and paid, and what they owe.",
    noun: "customer",
    empty: "Pick a customer to see their invoices, receipts and balance.",
  },
  supplier: {
    title: "Supplier ledger",
    description: "What a supplier billed you and was paid, and what you owe.",
    noun: "supplier",
    empty: "Pick a supplier to see their bills, payments and balance.",
  },
};

const GROUPS: { group: AccountGroup; label: string }[] = [
  { group: "asset", label: "Assets" },
  { group: "liability", label: "Liabilities" },
  { group: "equity", label: "Equity" },
  { group: "income", label: "Income" },
  { group: "expense", label: "Expenses" },
];

/** A statement line: a posting, or the opening and closing lines around them. */
type StatementLine =
  | { kind: "row"; key: string; row: LedgerRow }
  | { kind: "opening"; key: "opening"; date: CalendarDate | null }
  | { kind: "closing"; key: "closing"; date: CalendarDate | null };

const isZero = (amount: string) => !/[1-9]/.test(amount);

const Amount: FC<{ value: string }> = ({ value }) =>
  isZero(value) ? (
    <Typography.Text type="secondary">—</Typography.Text>
  ) : (
    <Typography.Text className="list-amount">
      {formatAmount(value)}
    </Typography.Text>
  );

const BalanceText: FC<{ balance: Balance; strong?: boolean }> = ({
  balance,
  strong,
}) => (
  <Typography.Text
    strong={strong}
    className="list-amount"
    aria-label={balanceLabel(balance)}
  >
    {formatAmount(balance.amount)}
    {balance.side && (
      <span className={`ledger-side ledger-side-${balance.side.toLowerCase()}`}>
        {balance.side}
      </span>
    )}
  </Typography.Text>
);

const Tile: FC<{ label: string; value: ReactNode; hint: ReactNode }> = ({
  label,
  value,
  hint,
}) => (
  <div className="ledger-tile">
    <Typography.Text type="secondary" className="ledger-tile-label">
      {label}
    </Typography.Text>
    <div className="ledger-tile-value">{value}</div>
    <Typography.Text type="secondary" className="ledger-tile-hint">
      {hint}
    </Typography.Text>
  </div>
);

/**
 * One account's, customer's or supplier's ledger: opening balance, every posting
 * with the balance after it, and the closing balance. The choices live in the
 * address, so a statement can be bookmarked or linked to.
 */
const LedgerPage: FC<{ kind: LedgerKind }> = ({ kind }) => {
  const copy = COPY[kind];
  const can = usePermission();
  const [params, setParams] = useSearchParams();
  const search = readLedgerSearch(params);
  const choose = (change: Partial<LedgerSearch>) =>
    setParams(ledgerSearch({ ...search, page: 1, ...change }));

  const query: LedgerQuery = {
    page: search.page,
    limit: PAGE_SIZE,
    ...(search.from ? { from: search.from } : {}),
    ...(search.to ? { to: search.to } : {}),
  };
  const accountLedger = useAccountLedgerQuery(
    kind === "account" ? search.id : null,
    query,
  );
  const partyLedger = usePartyLedgerQuery(
    kind === "account" ? null : search.id,
    query,
  );
  const ledger = kind === "account" ? accountLedger : partyLedger;
  const statement: LedgerStatement | undefined = ledger.data;
  const subject =
    kind === "account" ? accountLedger.data?.account : partyLedger.data?.party;
  // A foreign party: the ledger is in the base currency, with its own alongside.
  const foreignClosing =
    kind === "account" ? null : (partyLedger.data?.foreignClosing ?? null);
  const foreignCurrency = foreignClosing?.currency ?? null;

  const accounts = useAccountsQuery();
  const parties = usePartiesQuery({
    type: kind === "supplier" ? "supplier" : "customer",
    page: 1,
    limit: 100,
  });
  const presets = useRangePresets(can("period.view"));
  const download = useDownloadMutation();

  const options = useMemo((): SelectProps["options"] => {
    if (kind !== "account") {
      return (parties.data?.parties ?? []).map((party) => ({
        value: party.id,
        label: `${party.code} · ${party.name}${party.isActive ? "" : " (inactive)"}`,
      }));
    }
    return GROUPS.map(({ group, label }) => ({
      label,
      title: label,
      options: (accounts.data ?? [])
        .filter((account) => account.group === group)
        .map((account) => ({
          value: account.id,
          label: `${account.code} · ${account.name}${account.isActive ? "" : " (inactive)"}`,
        })),
    })).filter((group) => group.options.length > 0);
  }, [kind, accounts.data, parties.data]);

  // A supplier opened on the customer page (or the other way round): move it.
  const party = partyLedger.data?.party;
  if (kind !== "account" && party && party.type !== kind) {
    return (
      <Navigate
        to={`${ledgerPath(party.type)}?${ledgerSearch(search)}`}
        replace
      />
    );
  }

  const pagination = statement?.pagination;
  const lastPage =
    pagination && pagination.page >= Math.max(pagination.totalPages, 1);
  const lines: StatementLine[] = statement
    ? [
        ...(search.page === 1
          ? [
              {
                kind: "opening" as const,
                key: "opening" as const,
                date: search.from,
              },
            ]
          : []),
        ...statement.rows.map((row) => ({
          kind: "row" as const,
          key: row.id,
          row,
        })),
        ...(lastPage && statement.rows.length > 0
          ? [
              {
                kind: "closing" as const,
                key: "closing" as const,
                date: search.to,
              },
            ]
          : []),
      ]
    : [];

  const voucherLink = (row: LedgerRow) =>
    can("voucher.view") ? (
      <Link
        to={`${voucherType(row.voucherType).path}/${row.voucherId}`}
        className="ledger-voucher-number"
      >
        {row.voucherNumber}
      </Link>
    ) : (
      <Typography.Text className="ledger-voucher-number">
        {row.voucherNumber}
      </Typography.Text>
    );

  const particulars: TableColumnsType<StatementLine>[number] = {
    title: "Particulars",
    key: "particulars",
    responsive: ["md"],
    render: (_, line) => {
      if (line.kind !== "row") return null;
      const { row } = line;
      // The Customers and Suppliers accounts name the party on every row.
      const who = kind === "account" ? row.party?.name : undefined;
      if (!who && !row.narration) {
        return <Typography.Text type="secondary">—</Typography.Text>;
      }
      return (
        <div className="ledger-particulars">
          {who && <Typography.Text>{who}</Typography.Text>}
          {row.narration && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {row.narration}
            </Typography.Text>
          )}
        </div>
      );
    },
  };

  const columns: TableColumnsType<StatementLine> = [
    {
      title: "Date",
      key: "date",
      width: 120,
      responsive: ["sm"],
      render: (_, line) =>
        line.kind === "row" ? (
          <Typography.Text className="ledger-date">
            {formatCalendarDate(line.row.date)}
          </Typography.Text>
        ) : line.date ? (
          <Typography.Text type="secondary" className="ledger-date">
            {formatCalendarDate(line.date)}
          </Typography.Text>
        ) : null,
    },
    {
      title: "Voucher",
      key: "voucher",
      render: (_, line) => {
        if (line.kind !== "row") {
          return (
            <Typography.Text strong>
              {line.kind === "opening" ? "Opening balance" : "Closing balance"}
            </Typography.Text>
          );
        }
        const { row } = line;
        return (
          <div className="list-cell-main ledger-cell-voucher">
            <Typography.Text type="secondary" className="list-cell-code">
              {formatCalendarDate(row.date)}
            </Typography.Text>
            <span className="ledger-voucher">
              {voucherLink(row)}
              {row.isReversal && (
                <Tag color="orange" className="ledger-reversal">
                  Reversal
                </Tag>
              )}
            </span>
            <Typography.Text type="secondary" className="list-cell-sub">
              {row.voucherTypeName}
            </Typography.Text>
            <Typography.Text className="list-cell-code ledger-phone-amount">
              {isZero(row.debit)
                ? `Cr ${formatAmount(row.credit)}`
                : `Dr ${formatAmount(row.debit)}`}
            </Typography.Text>
          </div>
        );
      },
    },
    // Party ledgers name nobody else, so the column only earns its place with narrations.
    ...(kind === "account" || statement?.rows.some((row) => row.narration)
      ? [particulars]
      : []),
    {
      title: "Debit",
      key: "debit",
      align: "right",
      responsive: ["sm"],
      render: (_, line) =>
        line.kind === "row" ? (
          <Amount value={line.row.debit} />
        ) : line.kind === "closing" && statement ? (
          <Typography.Text strong className="list-amount">
            {formatAmount(statement.totals.debit)}
          </Typography.Text>
        ) : null,
    },
    {
      title: "Credit",
      key: "credit",
      align: "right",
      responsive: ["sm"],
      render: (_, line) =>
        line.kind === "row" ? (
          <Amount value={line.row.credit} />
        ) : line.kind === "closing" && statement ? (
          <Typography.Text strong className="list-amount">
            {formatAmount(statement.totals.credit)}
          </Typography.Text>
        ) : null,
    },
    ...(foreignCurrency
      ? [
          {
            title: `In ${foreignCurrency}`,
            key: "foreign",
            align: "right" as const,
            responsive: ["md" as const],
            render: (_: unknown, line: StatementLine) =>
              line.kind === "row" && line.row.foreign ? (
                <Typography.Text type="secondary" className="list-amount">
                  {isZero(line.row.foreign.debit)
                    ? `Cr ${formatAmount(line.row.foreign.credit)}`
                    : `Dr ${formatAmount(line.row.foreign.debit)}`}
                </Typography.Text>
              ) : line.kind === "closing" && foreignClosing ? (
                <BalanceText balance={foreignClosing} strong />
              ) : null,
          },
        ]
      : []),
    {
      title: "Balance",
      key: "balance",
      align: "right",
      render: (_, line) =>
        !statement ? null : line.kind === "row" ? (
          <BalanceText balance={line.row.balance} />
        ) : (
          <BalanceText
            balance={
              line.kind === "opening" ? statement.opening : statement.closing
            }
            strong
          />
        ),
    },
  ];

  const range: [Dayjs | null, Dayjs | null] = [
    search.from ? toDayjs(search.from) : null,
    search.to ? toDayjs(search.to) : null,
  ];
  const notFound =
    ledger.error instanceof ApiError && ledger.error.status === 404;
  const creditLimit =
    partyLedger.data?.party.type === "customer"
      ? partyLedger.data.party.creditLimit
      : null;

  return (
    <div className="ledger-page">
      <PageHeader
        eyebrow="Reports"
        title={copy.title}
        description={copy.description}
        documentTitle={subject ? `${subject.name} · ${copy.title}` : copy.title}
        actions={
          search.id && (
            <Button
              icon={<DownloadOutlined />}
              loading={download.isPending}
              disabled={!statement}
              onClick={() => {
                const id = search.id;
                if (!id) return;
                download.mutate(() =>
                  exportStatement(
                    kind === "account" ? "account" : "party",
                    id,
                    {
                      from: search.from ?? undefined,
                      to: search.to ?? undefined,
                    },
                  ),
                );
              }}
            >
              Export CSV
            </Button>
          )
        }
      />

      <section className="ledger-controls">
        <div className="ledger-control ledger-control-subject">
          <Typography.Text type="secondary" className="ledger-control-label">
            {kind === "account"
              ? "Account"
              : kind === "customer"
                ? "Customer"
                : "Supplier"}
          </Typography.Text>
          <Select
            showSearch={{ optionFilterProp: "label" }}
            placeholder={`Search ${copy.noun}s`}
            value={search.id ?? undefined}
            onChange={(id: string) => choose({ id })}
            options={options}
            loading={
              kind === "account" ? accounts.isPending : parties.isPending
            }
            className="ledger-select"
            aria-label={copy.noun}
          />
        </div>
        <div className="ledger-control">
          <Typography.Text type="secondary" className="ledger-control-label">
            Period
          </Typography.Text>
          <DatePicker.RangePicker
            value={range}
            allowEmpty={[true, true]}
            presets={presets}
            placeholder={["From the start", "Up to today"]}
            onChange={(dates) =>
              choose({
                from: dates?.[0] ? fromDayjs(dates[0]) : null,
                to: dates?.[1] ? fromDayjs(dates[1]) : null,
              })
            }
            className="ledger-range"
          />
        </div>
      </section>

      {!search.id ? (
        <section className="ledger-start">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={copy.empty}
          />
        </section>
      ) : ledger.isError ? (
        <section className="ledger-start">
          {notFound ? (
            <Result
              status="404"
              title={`${copy.noun[0].toUpperCase()}${copy.noun.slice(1)} not found`}
              subTitle={`It may belong to another company. Pick another ${copy.noun}.`}
            />
          ) : (
            <Result
              status="error"
              title="Couldn't load the ledger"
              subTitle={ledger.error.message}
              extra={
                <Button onClick={() => ledger.refetch()}>Try again</Button>
              }
            />
          )}
        </section>
      ) : (
        <>
          <div className="ledger-summary">
            {statement ? (
              <>
                <Tile
                  label="Opening balance"
                  value={<BalanceText balance={statement.opening} strong />}
                  hint={
                    search.from
                      ? `Before ${formatCalendarDate(search.from)}`
                      : "From the start of the books"
                  }
                />
                <Tile
                  label="Debits"
                  value={formatAmount(statement.totals.debit)}
                  hint="In this period"
                />
                <Tile
                  label="Credits"
                  value={formatAmount(statement.totals.credit)}
                  hint="In this period"
                />
                <Tile
                  label="Closing balance"
                  value={<BalanceText balance={statement.closing} strong />}
                  hint={
                    foreignClosing
                      ? `${foreignClosing.currency} ${formatAmount(foreignClosing.amount)}${foreignClosing.side ? ` ${foreignClosing.side}` : ""} in their currency`
                      : creditLimit !== null
                        ? `Credit limit ${formatAmount(creditLimit)}`
                        : search.to
                          ? `On ${formatCalendarDate(search.to)}`
                          : "Up to today"
                  }
                />
              </>
            ) : (
              [0, 1, 2, 3].map((index) => (
                <div key={index} className="ledger-tile">
                  <Skeleton active paragraph={{ rows: 1 }} />
                </div>
              ))
            )}
          </div>

          <ListPanel
            title={
              subject
                ? `${subject.code} · ${subject.name}${foreignCurrency ? ` (${foreignCurrency})` : ""}`
                : "Transactions"
            }
            count={pagination?.total}
          >
            <Table<StatementLine>
              rowKey="key"
              columns={columns}
              dataSource={lines}
              loading={
                ledger.isPending ||
                (ledger.isFetching && ledger.isPlaceholderData)
              }
              scroll={{ x: "max-content" }}
              rowClassName={(line) =>
                line.kind === "row"
                  ? line.row.isReversal
                    ? "ledger-row-reversal"
                    : ""
                  : "ledger-row-balance"
              }
              // Paged below: the opening and closing lines aren't postings, and
              // antd would cut them (or a posting) off its own page count.
              pagination={false}
              locale={{
                emptyText: (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No postings in this period"
                  />
                ),
              }}
            />
            {pagination && pagination.totalPages > 1 && (
              <Pagination
                className="ledger-pagination"
                current={search.page}
                pageSize={PAGE_SIZE}
                total={pagination.total}
                showSizeChanger={false}
                onChange={(page) => choose({ page })}
                showTotal={(count, [from, to]) =>
                  `${from}–${to} of ${count} postings`
                }
              />
            )}
          </ListPanel>
        </>
      )}
    </div>
  );
};

export default LedgerPage;
