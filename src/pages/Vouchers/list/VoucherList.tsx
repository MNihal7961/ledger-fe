import {
  CheckOutlined,
  CloseOutlined,
  FilterOutlined,
  HourglassOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Badge,
  Button,
  DatePicker,
  Empty,
  Input,
  Result,
  Segmented,
  Select,
  Table,
  Typography,
  type TableColumnsType,
  type TableProps,
} from "antd";
import type { Dayjs } from "dayjs";
import { useEffect, useMemo, useState, type FC } from "react";
import { Link, useSearchParams } from "react-router";
import ListPanel from "../../../components/common/ListPanel.tsx";
import { SearchInput } from "../../../components/common/ListFilters.tsx";
import {
  PaymentStatusTag,
  VoucherStatusTag,
} from "../../../components/voucher/VoucherStatusTag.tsx";
import {
  VOUCHER_TYPES,
  voucherType,
  type VoucherTypeInfo,
} from "../../../config/voucherTypes.tsx";
import { useAuth } from "../../../context/auth/useAuth.ts";
import { usePartiesQuery } from "../../../hooks/api/useMasterApi.ts";
import { useUsersQuery } from "../../../hooks/api/useUserApi.ts";
import {
  useBulkPostMutation,
  useVoucherListQuery,
} from "../../../hooks/api/useVoucherApi.ts";
import { useCompanySettings } from "../../../hooks/useCompanySettings.ts";
import { useConfirmDialog } from "../../../hooks/useConfirmDialog.tsx";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue.ts";
import { usePermission } from "../../../hooks/usePermission.ts";
import type {
  BulkPostResult,
  PaymentStatus,
  VoucherListItem,
  VoucherSortField,
  VoucherStatus,
} from "../../../interface/voucher.ts";
import {
  formatCalendarDate,
  fromDayjs,
  toDayjs,
} from "../../../utils/calendarDate.ts";
import { isForeign } from "../../../utils/currency.ts";
import { formatAmount, isValidAmount } from "../../../utils/money.ts";
import {
  EMPTY_LIST_SEARCH,
  readVoucherListSearch,
  toListParams,
  voucherListSearch,
  type VoucherListSearch,
} from "../../../utils/voucherList.ts";
import { PARTY_TYPE } from "../form/voucherForm.ts";
import "../../../components/common/ListPanel.scss";
import "./VoucherList.scss";

const PAGE_SIZE = 20;

const STATUS_OPTIONS: { value: VoucherStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "posted", label: "Posted" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: "unpaid", label: "Unpaid" },
  { value: "partly_paid", label: "Partly paid" },
  { value: "paid", label: "Paid" },
];

// The list owns these keys in the address; others (the new-voucher drawer's
// `new`) are left as they are.
const LIST_KEYS = [
  "q",
  "type",
  "status",
  "payment",
  "party",
  "user",
  "from",
  "to",
  "min",
  "max",
  "sort",
  "order",
  "page",
  "approval",
];

const voucherHref = (voucher: { type: VoucherListItem["type"]; id: string }) =>
  `${voucherType(voucher.type).path}/${voucher.id}`;

/**
 * An amount filter that's applied when you leave the box or press Enter. Give it
 * `key={value}` so it starts again from the address when that changes.
 */
const AmountInput: FC<{
  value: string | null;
  placeholder: string;
  onCommit: (value: string | null) => void;
}> = ({ value, placeholder, onCommit }) => {
  const [text, setText] = useState(value ?? "");
  const commit = () => {
    const clean = text.trim();
    if (!clean) onCommit(null);
    else if (isValidAmount(clean)) onCommit(clean);
    else setText(value ?? "");
  };
  return (
    <Input
      value={text}
      inputMode="decimal"
      placeholder={placeholder}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onPressEnter={commit}
      className="voucher-list-amount"
      aria-label={placeholder}
      allowClear
    />
  );
};

/** Anyone, me, or, for people who may see users, any user. */
const CreatedBySelect: FC<{
  value: string | null;
  onChange: (value: string | null) => void;
}> = ({ value, onChange }) => {
  const { user } = useAuth();
  const can = usePermission();
  return can("user.view") ? (
    <AllUsersSelect value={value} onChange={onChange} meId={user?.id} />
  ) : (
    <Select
      allowClear
      placeholder="Created by anyone"
      value={value ?? undefined}
      onChange={(next?: string) => onChange(next ?? null)}
      options={user ? [{ value: user.id, label: "Me" }] : []}
      className="list-filter"
      aria-label="Created by"
    />
  );
};

// Only mounted for people with user.view: the users list needs it.
const AllUsersSelect: FC<{
  value: string | null;
  onChange: (value: string | null) => void;
  meId?: string;
}> = ({ value, onChange, meId }) => {
  const users = useUsersQuery({ page: 1, limit: 100 });
  return (
    <Select
      allowClear
      showSearch={{ optionFilterProp: "label" }}
      placeholder="Created by anyone"
      value={value ?? undefined}
      onChange={(next?: string) => onChange(next ?? null)}
      loading={users.isPending}
      options={(users.data?.users ?? []).map((u) => ({
        value: u.id,
        label: u.id === meId ? `${u.name} (me)` : u.name,
      }))}
      className="list-filter voucher-list-user"
      aria-label="Created by"
    />
  );
};

interface VoucherListProps {
  /** A type's own page lists only that type. */
  type?: VoucherTypeInfo;
}

/**
 * The voucher console: search, filters, sorting and server-side paging, all kept
 * in the address. Drafts can be picked and posted together.
 */
const VoucherList: FC<VoucherListProps> = ({ type }) => {
  const can = usePermission();
  const confirm = useConfirmDialog();
  const { baseCurrency, makerChecker } = useCompanySettings();
  const [params, setParams] = useSearchParams();
  const search = readVoucherListSearch(params);
  const update = (change: Partial<VoucherListSearch>) =>
    setParams((prev) => {
      const next = new URLSearchParams(
        voucherListSearch({ ...search, page: 1, ...change }),
      );
      for (const [key, value] of prev) {
        if (!LIST_KEYS.includes(key)) next.set(key, value);
      }
      return next;
    });

  // The search box updates the address once typing pauses.
  const [searchText, setSearchText] = useState(search.search);
  const debouncedSearch = useDebouncedValue(searchText.trim(), 400);
  useEffect(() => {
    if (debouncedSearch !== search.search.trim()) {
      update({ search: debouncedSearch });
    }
    // Only typing should trigger this, not every address change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const [showMore, setShowMore] = useState(
    Boolean(
      search.partyId ||
      search.createdBy ||
      search.paymentStatus ||
      search.amountMin ||
      search.amountMax,
    ),
  );
  // Maker–checker: the drafts someone else made, for this user to approve.
  const approvals = makerChecker && can("voucher.post");
  const awaiting = approvals && search.awaitingApproval;
  const listParams = toListParams(
    { ...search, awaitingApproval: awaiting },
    PAGE_SIZE,
    type?.code,
  );
  const list = useVoucherListQuery(listParams);
  const total = list.data?.pagination.total ?? 0;

  const partyKind =
    type && type.code !== "JV" ? PARTY_TYPE[type.code] : undefined;
  const customers = usePartiesQuery({
    type: "customer",
    page: 1,
    limit: 100,
  });
  const suppliers = usePartiesQuery({
    type: "supplier",
    page: 1,
    limit: 100,
  });
  const partyOptions = useMemo(() => {
    const group = (
      label: string,
      parties:
        { parties: { id: string; code: string; name: string }[] } | undefined,
    ) => ({
      label,
      title: label,
      options: (parties?.parties ?? []).map((party) => ({
        value: party.id,
        label: `${party.code} · ${party.name}`,
      })),
    });
    return [
      ...(partyKind !== "supplier" ? [group("Customers", customers.data)] : []),
      ...(partyKind !== "customer" ? [group("Suppliers", suppliers.data)] : []),
    ];
  }, [partyKind, customers.data, suppliers.data]);

  // Payment status means something only for sales and purchase invoices.
  const invoiceTypes = type ? [type.code] : search.types;
  const paymentApplies =
    invoiceTypes.length > 0 &&
    invoiceTypes.every((code) => code === "SI" || code === "PI");

  const moreCount = [
    search.partyId,
    search.createdBy,
    paymentApplies ? search.paymentStatus : null,
    search.amountMin,
    search.amountMax,
  ].filter(Boolean).length;
  const filtered =
    search.awaitingApproval ||
    Boolean(search.search) ||
    (!type && search.types.length > 0) ||
    search.statuses.length > 0 ||
    Boolean(search.dateFrom || search.dateTo) ||
    moreCount > 0;

  // ---- Bulk posting ----
  const canPost = can("voucher.post");
  const bulkPost = useBulkPostMutation();
  const [picked, setPicked] = useState<string[]>([]);
  const [bulkResult, setBulkResult] = useState<{
    result: BulkPostResult;
    names: Map<string, string>;
  } | null>(null);
  const rows = list.data?.vouchers;
  const draftsOnPage = (rows ?? []).filter((row) => row.status === "draft");
  // Only drafts still on this page count, so a refetch or a new page drops the rest.
  const selected = picked.filter((id) =>
    draftsOnPage.some((row) => row.id === id),
  );
  const setSelected = setPicked;

  const postSelected = () => {
    const ids = selected;
    const names = new Map(
      (rows ?? [])
        .filter((row) => ids.includes(row.id))
        .map((row) => [
          row.id,
          `Draft ${row.typeName.toLowerCase()} of ${formatCalendarDate(row.date)}${row.party ? ` for ${row.party.name}` : ""}`,
        ]),
    );
    confirm({
      title: `Post ${ids.length} draft${ids.length === 1 ? "" : "s"}?`,
      content:
        "Each one gets the next number and writes its ledger rows. Any that can't be posted (a locked date, say) stay drafts and are listed afterwards.",
      icon: <CheckOutlined />,
      okText: `Post ${ids.length}`,
      onOk: () =>
        bulkPost
          .mutateAsync(ids)
          .then((result) => setBulkResult({ result, names }))
          .catch(() => undefined),
    });
  };

  const sortOrder = (key: VoucherSortField) =>
    search.sortBy === key
      ? search.order === "asc"
        ? ("ascend" as const)
        : ("descend" as const)
      : null;

  const columns: TableColumnsType<VoucherListItem> = [
    {
      title: "Number",
      key: "number",
      sorter: true,
      sortOrder: sortOrder("number"),
      sortDirections: ["descend", "ascend"],
      render: (_, voucher) => (
        <div className="list-cell-main voucher-list-number">
          <Link to={voucherHref(voucher)} className="voucher-list-link">
            {voucher.number ?? (
              <span className="voucher-list-draft">Draft</span>
            )}
          </Link>
          {!type && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {voucher.typeName}
            </Typography.Text>
          )}
          <Typography.Text type="secondary" className="list-cell-code">
            {formatCalendarDate(voucher.date)}
            {voucher.party ? ` · ${voucher.party.name}` : ""}
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Date",
      key: "date",
      responsive: ["sm"],
      sorter: true,
      sortOrder: sortOrder("date"),
      sortDirections: ["descend", "ascend"],
      render: (_, voucher) => (
        <Typography.Text className="voucher-list-date">
          {formatCalendarDate(voucher.date)}
        </Typography.Text>
      ),
    },
    {
      title: "Party",
      key: "party",
      responsive: ["md"],
      render: (_, voucher) =>
        voucher.party ? (
          <div className="list-cell-main voucher-list-party">
            <Typography.Text>{voucher.party.name}</Typography.Text>
            <Typography.Text type="secondary" className="list-cell-sub">
              {voucher.party.code}
            </Typography.Text>
          </div>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      title: "Reference",
      key: "reference",
      responsive: ["xl"],
      render: (_, voucher) =>
        voucher.reference || (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      title: "Total",
      key: "total",
      align: "right",
      sorter: true,
      sortOrder: sortOrder("total"),
      sortDirections: ["descend", "ascend"],
      render: (_, voucher) => (
        <div className="voucher-list-total">
          <Typography.Text
            className="list-amount"
            delete={voucher.status === "cancelled"}
          >
            {isForeign(voucher.currency, baseCurrency) && (
              <span className="voucher-list-currency">{voucher.currency} </span>
            )}
            {formatAmount(voucher.total)}
          </Typography.Text>
          {isForeign(voucher.currency, baseCurrency) && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {baseCurrency} {formatAmount(voucher.baseTotal)}
            </Typography.Text>
          )}
          {voucher.paymentStatus === "partly_paid" && voucher.outstanding && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {formatAmount(voucher.outstanding)} due
            </Typography.Text>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      render: (_, voucher) => (
        <div className="voucher-list-status">
          <VoucherStatusTag status={voucher.status} />
          {voucher.paymentStatus && (
            <PaymentStatusTag status={voucher.paymentStatus} />
          )}
        </div>
      ),
    },
    {
      title: "Created by",
      key: "createdBy",
      responsive: ["lg"],
      render: (_, voucher) => (
        <Typography.Text type="secondary">
          {voucher.createdBy?.name ?? "—"}
        </Typography.Text>
      ),
    },
  ];

  const onTableChange: TableProps<VoucherListItem>["onChange"] = (
    pagination,
    _filters,
    sorter,
    extra,
  ) => {
    if (extra.action === "paginate") {
      update({ page: pagination.current ?? 1 });
      return;
    }
    if (extra.action === "sort" && !Array.isArray(sorter)) {
      const key = sorter.columnKey as VoucherSortField | undefined;
      update(
        sorter.order && key
          ? { sortBy: key, order: sorter.order === "ascend" ? "asc" : "desc" }
          : { sortBy: "date", order: "desc" },
      );
    }
  };

  const range: [Dayjs | null, Dayjs | null] = [
    search.dateFrom ? toDayjs(search.dateFrom) : null,
    search.dateTo ? toDayjs(search.dateTo) : null,
  ];
  return (
    <ListPanel
      title={type ? `All ${type.plural.toLowerCase()}` : "Vouchers"}
      count={list.data ? total : undefined}
      filters={
        <>
          {approvals && (
            <Segmented
              value={awaiting ? "approval" : "all"}
              onChange={(value) =>
                update({ awaitingApproval: value === "approval" })
              }
              options={[
                { value: "all", label: "All" },
                {
                  value: "approval",
                  label: (
                    <span className="voucher-list-approval">
                      <HourglassOutlined /> Awaiting my approval
                    </span>
                  ),
                },
              ]}
              aria-label="Show"
            />
          )}
          <SearchInput
            value={searchText}
            onChange={setSearchText}
            placeholder="Search number, party, reference"
          />
          {!type && (
            <Select
              mode="multiple"
              allowClear
              maxTagCount="responsive"
              placeholder="All types"
              showSearch={{ optionFilterProp: "label" }}
              value={search.types}
              onChange={(types) => update({ types })}
              options={VOUCHER_TYPES.map((info) => ({
                value: info.code,
                label: info.plural,
              }))}
              className="list-filter voucher-list-multi"
              aria-label="Filter by type"
            />
          )}
          <Select
            mode="multiple"
            allowClear
            maxTagCount="responsive"
            placeholder="All statuses"
            showSearch={{ optionFilterProp: "label" }}
            value={search.statuses}
            onChange={(statuses) => update({ statuses })}
            options={STATUS_OPTIONS}
            className="list-filter voucher-list-multi"
            aria-label="Filter by status"
          />
          <DatePicker.RangePicker
            value={range}
            allowEmpty={[true, true]}
            placeholder={["From", "To"]}
            onChange={(dates) =>
              update({
                dateFrom: dates?.[0] ? fromDayjs(dates[0]) : null,
                dateTo: dates?.[1] ? fromDayjs(dates[1]) : null,
              })
            }
            className="voucher-list-range"
            aria-label="Filter by date"
          />
          <Badge count={moreCount} size="small" color="blue">
            <Button
              icon={<FilterOutlined />}
              onClick={() => setShowMore((open) => !open)}
              aria-expanded={showMore}
            >
              More filters
            </Button>
          </Badge>
          {filtered && (
            <Button
              type="text"
              icon={<CloseOutlined />}
              onClick={() => {
                setSearchText("");
                update({
                  ...EMPTY_LIST_SEARCH,
                  sortBy: search.sortBy,
                  order: search.order,
                });
              }}
            >
              Clear
            </Button>
          )}
        </>
      }
    >
      {showMore && (
        <div className="voucher-list-more">
          <Select
            allowClear
            showSearch={{ optionFilterProp: "label" }}
            placeholder={
              partyKind === "customer"
                ? "Any customer"
                : partyKind === "supplier"
                  ? "Any supplier"
                  : "Any party"
            }
            value={search.partyId ?? undefined}
            onChange={(partyId?: string) =>
              update({ partyId: partyId ?? null })
            }
            options={partyOptions}
            className="list-filter voucher-list-party-filter"
            aria-label="Filter by party"
          />
          <CreatedBySelect
            value={search.createdBy}
            onChange={(createdBy) => update({ createdBy })}
          />
          {paymentApplies && (
            <Select
              allowClear
              placeholder="Any payment status"
              value={search.paymentStatus ?? undefined}
              onChange={(paymentStatus?: PaymentStatus) =>
                update({ paymentStatus: paymentStatus ?? null })
              }
              options={PAYMENT_OPTIONS}
              className="list-filter"
              aria-label="Filter by payment status"
            />
          )}
          <div className="voucher-list-amounts">
            <AmountInput
              key={`min-${search.amountMin}`}
              value={search.amountMin}
              placeholder="Min total"
              onCommit={(amountMin) => update({ amountMin })}
            />
            <Typography.Text type="secondary">to</Typography.Text>
            <AmountInput
              key={`max-${search.amountMax}`}
              value={search.amountMax}
              placeholder="Max total"
              onCommit={(amountMax) => update({ amountMax })}
            />
          </div>
        </div>
      )}

      {bulkResult && (
        <Alert
          className="voucher-list-alert"
          type={bulkResult.result.failed > 0 ? "warning" : "success"}
          showIcon
          closable={{ onClose: () => setBulkResult(null) }}
          title={`${bulkResult.result.posted} posted${bulkResult.result.failed > 0 ? `, ${bulkResult.result.failed} not posted` : ""}`}
          description={
            bulkResult.result.failed > 0 ? (
              <ul className="voucher-list-failures">
                {bulkResult.result.results
                  .filter((item) => !item.ok)
                  .map((item) => (
                    <li key={item.voucherId}>
                      <Typography.Text strong>
                        {bulkResult.names.get(item.voucherId) ?? "A draft"}:
                      </Typography.Text>{" "}
                      {item.error?.message}
                    </li>
                  ))}
              </ul>
            ) : (
              bulkResult.result.results
                .map((item) => item.number)
                .filter(Boolean)
                .join(", ")
            )
          }
        />
      )}

      {canPost && selected.length > 0 && (
        <div className="voucher-list-bulk">
          <Typography.Text strong>
            {selected.length} draft{selected.length === 1 ? "" : "s"} selected
          </Typography.Text>
          <div className="voucher-list-bulk-actions">
            <Button onClick={() => setSelected([])}>Clear</Button>
            <Button
              type="primary"
              icon={<CheckOutlined />}
              loading={bulkPost.isPending}
              onClick={postSelected}
            >
              Post selected
            </Button>
          </div>
        </div>
      )}

      {list.isError ? (
        <Result
          status="error"
          title="Couldn't load vouchers"
          subTitle={list.error.message}
          extra={<Button onClick={() => list.refetch()}>Try again</Button>}
        />
      ) : (
        <Table<VoucherListItem>
          rowKey="id"
          columns={columns}
          dataSource={rows}
          loading={
            list.isPending || (list.isFetching && list.isPlaceholderData)
          }
          scroll={{ x: "max-content" }}
          rowClassName={(voucher) =>
            voucher.status === "cancelled" ? "voucher-list-cancelled" : ""
          }
          rowSelection={
            canPost && draftsOnPage.length > 0
              ? {
                  selectedRowKeys: selected,
                  onChange: (keys) => setSelected(keys as string[]),
                  getCheckboxProps: (voucher) => ({
                    disabled: voucher.status !== "draft",
                    "aria-label": voucher.number ?? "Select draft",
                  }),
                }
              : undefined
          }
          onChange={onTableChange}
          pagination={{
            current: search.page,
            pageSize: PAGE_SIZE,
            total,
            showSizeChanger: false,
            hideOnSinglePage: true,
            showTotal: (count, [from, to]) => `${from}–${to} of ${count}`,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  awaiting
                    ? "Nothing is waiting for your approval"
                    : filtered
                      ? "No vouchers match these filters"
                      : type
                        ? `No ${type.plural.toLowerCase()} yet`
                        : "No vouchers yet"
                }
              />
            ),
          }}
        />
      )}
    </ListPanel>
  );
};

export default VoucherList;
