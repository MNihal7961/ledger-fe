import { CheckOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Result,
  Skeleton,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from "antd";
import type { FC, ReactNode } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import LedgerRows from "../../components/voucher/LedgerRows.tsx";
import VoucherNumber from "../../components/voucher/VoucherNumber.tsx";
import VoucherTypeTag from "../../components/voucher/VoucherTypeTag.tsx";
import {
  newVoucherPath,
  voucherType,
  type VoucherTypeInfo,
} from "../../config/voucherTypes.tsx";
import {
  useNextVoucherNumberQuery,
  usePostVoucherMutation,
  useVoucherQuery,
} from "../../hooks/api/useVoucherApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import type {
  Voucher,
  VoucherEntry,
  VoucherLine,
} from "../../interface/voucher.ts";
import { ledgerPath } from "../../routes/paths.ts";
import { formatCalendarDate } from "../../utils/calendarDate.ts";
import { formatDateTime } from "../../utils/format.ts";
import { formatAmount } from "../../utils/money.ts";
import "../../components/common/ListPanel.scss";
import { PARTY_TYPE } from "./form/voucherForm.ts";
import "./form/VoucherForm.scss";
import "./VoucherDetail.scss";

const STATUS: Record<string, { label: string; color: string }> = {
  draft: { label: "Draft", color: "warning" },
  posted: { label: "Posted", color: "success" },
  cancelled: { label: "Cancelled", color: "default" },
};

const Detail: FC<{ label: string; children: ReactNode }> = ({
  label,
  children,
}) => (
  <div className="voucher-detail-field">
    <Typography.Text type="secondary" className="voucher-detail-label">
      {label}
    </Typography.Text>
    <div className="voucher-detail-value">{children}</div>
  </div>
);

const amountColumn = <T,>(title: string, key: keyof T & string) => ({
  title,
  dataIndex: key,
  align: "right" as const,
  render: (value: string) => (
    <Typography.Text className="voucher-detail-amount">
      {formatAmount(value)}
    </Typography.Text>
  ),
});

// Lines and entries have no ids of their own; their order never changes.
const withKeys = <T,>(rows: T[]) => rows.map((row, key) => ({ ...row, key }));

const LINE_COLUMNS: TableColumnsType<VoucherLine> = [
  {
    title: "Item",
    key: "item",
    render: (_, line) => (
      <div className="list-cell-main">
        <Typography.Text strong>{line.itemName}</Typography.Text>
        <Typography.Text type="secondary" className="list-cell-sub">
          {line.itemCode}
          {line.description ? ` · ${line.description}` : ""}
        </Typography.Text>
      </div>
    ),
  },
  { title: "Qty", dataIndex: "qty", align: "right" },
  amountColumn<VoucherLine>("Rate", "rate"),
  {
    title: "Disc %",
    dataIndex: "discountPercent",
    align: "right",
    responsive: ["md"],
    render: (value: number) => (value ? `${value}%` : "—"),
  },
  amountColumn<VoucherLine>("Net", "net"),
  {
    title: "VAT",
    key: "vat",
    align: "right",
    responsive: ["sm"],
    render: (_, line) => (
      <div className="list-cell-main voucher-detail-vat">
        <Typography.Text className="voucher-detail-amount">
          {formatAmount(line.vat)}
        </Typography.Text>
        <Typography.Text type="secondary" className="list-cell-sub">
          {line.taxRate}%
        </Typography.Text>
      </div>
    ),
  },
  amountColumn<VoucherLine>("Total", "total"),
];

const ENTRY_COLUMNS: TableColumnsType<VoucherEntry> = [
  {
    title: "Account",
    key: "account",
    render: (_, entry) =>
      entry.account ? `${entry.account.code} · ${entry.account.name}` : "—",
  },
  {
    title: "Party",
    key: "party",
    responsive: ["sm"],
    render: (_, entry) =>
      entry.party?.name ?? (
        <Typography.Text type="secondary">—</Typography.Text>
      ),
  },
  {
    title: "Description",
    dataIndex: "description",
    responsive: ["md"],
    render: (text: string) =>
      text || <Typography.Text type="secondary">—</Typography.Text>,
  },
  amountColumn<VoucherEntry>("Debit", "debit"),
  amountColumn<VoucherEntry>("Credit", "credit"),
];

const TotalsBlock: FC<{ voucher: Voucher }> = ({ voucher }) => {
  const { totals } = voucher;
  const rows: [string, string][] = [
    ["Amount", totals.amount],
    ["Discount", totals.discount],
    ["Net", totals.net],
    ["VAT", totals.vat],
    ...(totals.roundOff !== "0.00"
      ? [["Round off", totals.roundOff] as [string, string]]
      : []),
  ];
  return (
    <div className="voucher-totals voucher-detail-totals">
      {rows.map(([label, value]) => (
        <div key={label} className="voucher-totals-row">
          <Typography.Text type="secondary">{label}</Typography.Text>
          <Typography.Text className="voucher-totals-value">
            {formatAmount(value)}
          </Typography.Text>
        </div>
      ))}
      <div className="voucher-totals-row voucher-totals-total">
        <Typography.Text strong>Total</Typography.Text>
        <Typography.Text strong className="voucher-totals-value">
          {formatAmount(totals.total)}
        </Typography.Text>
      </div>
    </div>
  );
};

/** One saved voucher: its number, details, lines and the ledger rows it posts. */
const VoucherDetailPage: FC<{ type: VoucherTypeInfo }> = ({ type }) => {
  const { voucherId } = useParams();
  const navigate = useNavigate();
  const can = usePermission();
  const voucher = useVoucherQuery(voucherId);
  const post = usePostVoucherMutation();
  const confirm = useConfirmDialog();
  const data = voucher.data;
  const isDraft = data?.status === "draft";
  const nextNumber = useNextVoucherNumberQuery(
    type.code,
    data?.date ?? "",
    Boolean(isDraft && can("voucher.post")),
  );

  if (voucher.isError) {
    return (
      <Result
        status={voucher.error.status === 404 ? "404" : "error"}
        title={
          voucher.error.status === 404
            ? "Voucher not found"
            : "Couldn't load the voucher"
        }
        subTitle={
          voucher.error.status === 404
            ? "It isn't in the selected branch. Switch branch if it belongs to another one."
            : voucher.error.message
        }
        extra={
          <Button onClick={() => navigate(type.path)}>
            Back to {type.plural.toLowerCase()}
          </Button>
        }
      />
    );
  }

  // A voucher opened under another type's address moves to its own.
  if (data && data.type !== type.code) {
    return (
      <Navigate to={`${voucherType(data.type).path}/${data.id}`} replace />
    );
  }

  const confirmPost = () =>
    confirm({
      title: `Post this ${type.name.toLowerCase()}?`,
      content: (
        <>
          It gets the next number
          {nextNumber.data ? (
            <>
              {" "}
              (
              <Typography.Text strong>
                {nextNumber.data.nextNumber}
              </Typography.Text>{" "}
              if nobody posts first)
            </>
          ) : null}{" "}
          and its rows are written to the ledger. A posted voucher can't be
          deleted.
        </>
      ),
      icon: <CheckOutlined />,
      tone: "primary",
      okText: "Post",
      onOk: () =>
        data?.id ? post.mutateAsync(data.id).catch(() => undefined) : undefined,
    });

  const status = data ? (STATUS[data.status] ?? STATUS.draft) : null;
  const title = data
    ? (data.number ?? `Draft ${type.name.toLowerCase()}`)
    : type.name;

  return (
    <div className="voucher-detail-page">
      <PageHeader
        eyebrow={type.plural}
        title={title}
        documentTitle={data?.number ?? `Draft ${type.name.toLowerCase()}`}
        actions={
          <div className="voucher-detail-actions">
            {isDraft && can("voucher.post") && (
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={confirmPost}
                loading={post.isPending}
              >
                Post
              </Button>
            )}
            {can("voucher.create") && (
              <Button
                icon={<PlusOutlined />}
                onClick={() => navigate(newVoucherPath(type))}
              >
                New {type.name.toLowerCase()}
              </Button>
            )}
          </div>
        }
      />

      {!data ? (
        <div className="voucher-detail-panel">
          <Skeleton active paragraph={{ rows: 6 }} />
        </div>
      ) : (
        <>
          <section className="voucher-detail-panel">
            <div className="voucher-detail-grid">
              <Detail label="Number">
                <VoucherNumber number={data.number} size="large" />
              </Detail>
              <Detail label="Status">
                <Tag color={status?.color} className="voucher-detail-status">
                  {status?.label}
                </Tag>
              </Detail>
              <Detail label="Type">
                <VoucherTypeTag type={data.type} />
              </Detail>
              <Detail label="Date">
                <Typography.Text>
                  {formatCalendarDate(data.date)}
                </Typography.Text>
              </Detail>
              <Detail label="Financial year">
                <Typography.Text>
                  {data.financialYear ? `FY ${data.financialYear}` : "—"}
                </Typography.Text>
              </Detail>
              {data.party && data.type !== "JV" && (
                <Detail
                  label={
                    PARTY_TYPE[data.type] === "customer"
                      ? "Customer"
                      : "Supplier"
                  }
                >
                  {can("report.view") ? (
                    <Link
                      to={ledgerPath(PARTY_TYPE[data.type], data.party.id)}
                      className="voucher-detail-party"
                    >
                      {data.party.name}
                    </Link>
                  ) : (
                    <Typography.Text strong>{data.party.name}</Typography.Text>
                  )}
                </Detail>
              )}
              {data.cashBankAccount && (
                <Detail
                  label={data.type === "RV" ? "Received into" : "Paid from"}
                >
                  <Typography.Text>
                    {data.cashBankAccount.code} · {data.cashBankAccount.name}
                  </Typography.Text>
                </Detail>
              )}
              {(data.type === "RV" || data.type === "PV") && (
                <Detail label="Amount">
                  <Typography.Text strong className="voucher-detail-amount">
                    {formatAmount(data.totals.total)}
                  </Typography.Text>
                </Detail>
              )}
              <Detail label="Reference">
                <Typography.Text>{data.reference || "—"}</Typography.Text>
              </Detail>
              <Detail label={data.postedBy ? "Posted by" : "Created by"}>
                <Typography.Text>
                  {(data.postedBy ?? data.createdBy)?.name ?? "—"}
                  <Typography.Text type="secondary">
                    {" · "}
                    {formatDateTime(data.postedAt ?? data.createdAt)}
                  </Typography.Text>
                </Typography.Text>
              </Detail>
            </div>
            {data.narration && (
              <Detail label="Narration">
                <Typography.Paragraph className="voucher-detail-narration">
                  {data.narration}
                </Typography.Paragraph>
              </Detail>
            )}
          </section>

          {data.lines.length > 0 && (
            <section className="voucher-detail-panel">
              <Typography.Title level={5} className="voucher-detail-title">
                Items
              </Typography.Title>
              <Table<VoucherLine>
                columns={LINE_COLUMNS}
                dataSource={withKeys(data.lines)}
                pagination={false}
                size="middle"
                scroll={{ x: "max-content" }}
              />
              <TotalsBlock voucher={data} />
            </section>
          )}

          {data.entries.length > 0 && (
            <section className="voucher-detail-panel">
              <Typography.Title level={5} className="voucher-detail-title">
                Entries
              </Typography.Title>
              <Table<VoucherEntry>
                columns={ENTRY_COLUMNS}
                dataSource={withKeys(data.entries)}
                pagination={false}
                size="middle"
                scroll={{ x: "max-content" }}
              />
            </section>
          )}

          <section className="voucher-detail-panel">
            <div className="voucher-form-panel-head">
              <Typography.Title level={5} className="voucher-detail-title">
                Ledger entries
              </Typography.Title>
              <Typography.Text
                type="secondary"
                className="voucher-form-panel-note"
              >
                {data.status === "posted"
                  ? "Written to the ledger"
                  : "Written to the ledger when it's posted"}
              </Typography.Text>
            </div>
            <LedgerRows {...data.ledger} />
          </section>
        </>
      )}
    </div>
  );
};

export default VoucherDetailPage;
