import {
  CheckOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  FilePdfOutlined,
  HourglassOutlined,
  MoreOutlined,
  PrinterOutlined,
  StopOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Dropdown,
  Result,
  Segmented,
  Skeleton,
  Table,
  Typography,
  type MenuProps,
  type TableColumnsType,
} from "antd";
import { useState, type FC, type ReactNode } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import LedgerRows from "../../components/voucher/LedgerRows.tsx";
import VoucherNumber from "../../components/voucher/VoucherNumber.tsx";
import {
  PaymentStatusTag,
  VoucherStatusTag,
} from "../../components/voucher/VoucherStatusTag.tsx";
import VoucherTypeTag from "../../components/voucher/VoucherTypeTag.tsx";
import {
  voucherType,
  type VoucherTypeInfo,
} from "../../config/voucherTypes.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import {
  useCopyVoucherMutation,
  useDeleteVoucherMutation,
  useNextVoucherNumberQuery,
  usePostVoucherMutation,
  useVoucherPdfMutation,
  useVoucherQuery,
} from "../../hooks/api/useVoucherApi.ts";
import { useCompanySettings } from "../../hooks/useCompanySettings.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import type {
  Voucher,
  VoucherEntry,
  VoucherLine,
  VoucherStatus,
} from "../../interface/voucher.ts";
import { ledgerPath } from "../../routes/paths.ts";
import { saveFile } from "../../services/api/download.ts";
import { formatCalendarDate } from "../../utils/calendarDate.ts";
import { isForeign } from "../../utils/currency.ts";
import { formatDateTime } from "../../utils/format.ts";
import { formatAmount } from "../../utils/money.ts";
import { fromMinor, toMinor, toSignedMinor } from "../../utils/voucherMath.ts";
import "../../components/common/ListPanel.scss";
import CancelVoucherModal from "./CancelVoucherModal.tsx";
import VoucherFormDrawer from "./form/VoucherFormDrawer.tsx";
import VoucherHistory from "./VoucherHistory.tsx";
import { PARTY_TYPE } from "./form/voucherForm.ts";
import { isOwnDraft, voucherActions } from "./voucherActions.ts";
import "./form/VoucherForm.scss";
import "./VoucherDetail.scss";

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

const TotalsBlock: FC<{ voucher: Voucher; baseCurrency: string }> = ({
  voucher,
  baseCurrency,
}) => {
  const { totals } = voucher;
  const foreign = isForeign(voucher.currency, baseCurrency);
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
        <Typography.Text strong>
          {foreign ? `Total (${voucher.currency})` : "Total"}
        </Typography.Text>
        <Typography.Text strong className="voucher-totals-value">
          {formatAmount(totals.total)}
        </Typography.Text>
      </div>
      {foreign && (
        <div className="voucher-totals-row voucher-totals-base">
          <Typography.Text type="secondary">
            In {baseCurrency} at {voucher.exchangeRate}
          </Typography.Text>
          <Typography.Text type="secondary" className="voucher-totals-value">
            {formatAmount(voucher.baseTotals.total)}
          </Typography.Text>
        </div>
      )}
    </div>
  );
};

/** An invoice's payments: how much is settled, what's left, and by which receipts. */
const SettlementPanel: FC<{ voucher: Voucher }> = ({ voucher }) => {
  const settlement = voucher.settlement;
  if (!settlement) return null;
  const paymentType = voucherType(voucher.type === "PI" ? "PV" : "RV");
  return (
    <section className="voucher-detail-panel">
      <div className="voucher-form-panel-head">
        <Typography.Title level={5} className="voucher-detail-title">
          Payments
        </Typography.Title>
        <PaymentStatusTag status={settlement.paymentStatus} />
      </div>
      <div className="voucher-detail-figures">
        <Detail label="Invoice total">
          <Typography.Text className="voucher-detail-amount">
            {formatAmount(voucher.totals.total)}
          </Typography.Text>
        </Detail>
        <Detail label="Paid">
          <Typography.Text className="voucher-detail-amount">
            {formatAmount(settlement.settled)}
          </Typography.Text>
        </Detail>
        <Detail label="Outstanding">
          <Typography.Text strong className="voucher-detail-amount">
            {formatAmount(settlement.outstanding)}
          </Typography.Text>
        </Detail>
      </div>
      {settlement.payments.length > 0 ? (
        <div className="voucher-detail-links">
          {settlement.payments.map((payment) => (
            <div key={payment.id} className="voucher-detail-link-row">
              <div className="list-cell-main">
                <Link to={`${paymentType.path}/${payment.id}`}>
                  {payment.number}
                </Link>
                <Typography.Text type="secondary" className="list-cell-sub">
                  {paymentType.name} · {formatCalendarDate(payment.date)}
                </Typography.Text>
              </div>
              <Typography.Text className="voucher-detail-amount">
                {formatAmount(payment.amount)}
              </Typography.Text>
            </div>
          ))}
        </div>
      ) : (
        <Typography.Text type="secondary">
          No {paymentType.plural.toLowerCase()} are linked to it yet.
        </Typography.Text>
      )}
    </section>
  );
};

/** A receipt's or payment's links: which invoices it settles. */
const AllocationsPanel: FC<{ voucher: Voucher; baseCurrency: string }> = ({
  voucher,
  baseCurrency,
}) => {
  const foreign = isForeign(voucher.currency, baseCurrency);
  const invoiceType = voucherType(voucher.type === "PV" ? "PI" : "SI");
  const linked = voucher.allocations.reduce(
    (sum, allocation) => sum + (toMinor(allocation.amount) ?? 0n),
    0n,
  );
  const onAccount = (toMinor(voucher.totals.total) ?? 0n) - linked;
  return (
    <section className="voucher-detail-panel">
      <div className="voucher-form-panel-head">
        <Typography.Title level={5} className="voucher-detail-title">
          Invoices paid
        </Typography.Title>
        {onAccount > 0n && voucher.allocations.length > 0 && (
          <Typography.Text type="secondary" className="voucher-form-panel-note">
            {formatAmount(fromMinor(onAccount))} on account
          </Typography.Text>
        )}
      </div>
      {voucher.allocations.length > 0 ? (
        <div className="voucher-detail-links">
          {voucher.allocations.map((allocation) => (
            <div key={allocation.invoiceId} className="voucher-detail-link-row">
              <div className="list-cell-main">
                <Link to={`${invoiceType.path}/${allocation.invoiceId}`}>
                  {allocation.invoiceNumber}
                </Link>
                <Typography.Text type="secondary" className="list-cell-sub">
                  {invoiceType.name}
                  {foreign && ` · cleared at ${allocation.exchangeRate}`}
                </Typography.Text>
              </div>
              <Typography.Text className="voucher-detail-amount">
                {formatAmount(allocation.amount)}
              </Typography.Text>
            </div>
          ))}
        </div>
      ) : (
        <Typography.Text type="secondary">
          Not linked to any invoice: the whole amount is on account.
        </Typography.Text>
      )}
    </section>
  );
};

/**
 * One saved voucher: its number, status, details, lines and the ledger rows it
 * wrote, with what the user may do to it next (edit, post, cancel, delete, copy,
 * print). `?edit` in the address opens the edit drawer.
 */
const VoucherDetailPage: FC<{ type: VoucherTypeInfo }> = ({ type }) => {
  const { voucherId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const can = usePermission();
  const { activeBranch } = useBranch();
  const { user } = useAuth();
  const { baseCurrency, makerChecker } = useCompanySettings();
  const voucher = useVoucherQuery(voucherId);
  const post = usePostVoucherMutation();
  const copy = useCopyVoucherMutation();
  const remove = useDeleteVoucherMutation();
  const pdf = useVoucherPdfMutation();
  const confirm = useConfirmDialog();
  const [cancelling, setCancelling] = useState(false);
  const data = voucher.data;
  const status = (data?.status ?? "draft") as VoucherStatus;
  const actions = voucherActions(status, can, {
    makerChecker,
    ownDraft: data ? isOwnDraft(data, user?.id) : false,
  });
  const editing = Boolean(data && actions.edit && searchParams.has("edit"));
  const tab = searchParams.get("tab") === "history" ? "history" : "details";
  const setTab = (next: string) =>
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "history") params.set("tab", "history");
        else params.delete("tab");
        return params;
      },
      { replace: true },
    );
  const nextNumber = useNextVoucherNumberQuery(
    type.code,
    data?.date ?? "",
    Boolean(data && actions.post),
  );
  const name = type.name.toLowerCase();

  const setEditing = (open: boolean) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (open) next.set("edit", "");
        else next.delete("edit");
        return next;
      },
      { replace: !open },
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
            ? "It isn't in the selected branch, or it was a draft that has been deleted. Switch branch if it belongs to another one."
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
      title: makerChecker
        ? `Approve and post this ${name}?`
        : `Post this ${name}?`,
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
          deleted, only cancelled.
          {makerChecker &&
            data?.createdBy &&
            ` You approve it as the checker; ${data.createdBy.name} stays its maker.`}
        </>
      ),
      icon: <CheckOutlined />,
      tone: "primary",
      okText: makerChecker ? "Approve and post" : "Post",
      onOk: () =>
        data?.id
          ? post
              .mutateAsync({ id: data.id, version: data.version })
              .catch(() => undefined)
          : undefined,
    });

  const confirmCopy = () =>
    confirm({
      title: `Copy as a new draft ${name}?`,
      content: `Same ${data?.type === "JV" ? "entries" : "party and lines"}, dated today. ${data?.type === "RV" || data?.type === "PV" ? "Invoice links aren't copied. " : ""}You can change anything before posting it.`,
      icon: <CopyOutlined />,
      okText: "Copy",
      onOk: () =>
        data?.id
          ? copy
              .mutateAsync({ id: data.id })
              .then((draft) => navigate(`${type.path}/${draft.id}?edit`))
              .catch(() => undefined)
          : undefined,
    });

  const confirmDelete = () =>
    confirm({
      title: `Delete this draft ${name}?`,
      content:
        "It never took a number or wrote to the ledger, so nothing else changes. This can't be undone.",
      icon: <DeleteOutlined />,
      tone: "danger",
      okText: "Delete",
      onOk: () =>
        data?.id
          ? remove
              .mutateAsync(data.id)
              .then(() => navigate(type.path, { replace: true }))
              .catch(() => undefined)
          : undefined,
    });

  const menuItems: MenuProps["items"] = [
    ...(actions.copy
      ? [{ key: "copy", icon: <CopyOutlined />, label: "Copy as new draft" }]
      : []),
    { key: "pdf", icon: <FilePdfOutlined />, label: "Open PDF" },
    { key: "download", icon: <DownloadOutlined />, label: "Download PDF" },
    { key: "print", icon: <PrinterOutlined />, label: "Print this page" },
    ...(actions.cancel || actions.delete ? [{ type: "divider" as const }] : []),
    ...(actions.cancel
      ? [
          {
            key: "cancel",
            icon: <StopOutlined />,
            label: "Cancel voucher…",
            danger: true,
          },
        ]
      : []),
    ...(actions.delete
      ? [
          {
            key: "delete",
            icon: <DeleteOutlined />,
            label: "Delete draft",
            danger: true,
          },
        ]
      : []),
  ];
  const pdfName = () =>
    `${data?.number ?? `draft-${type.code.toLowerCase()}-${data?.date ?? ""}`}.pdf`;
  // The tab opens now, while the click still counts as the user's: a tab opened
  // after the download would be blocked as a pop-up.
  const openPdf = () => {
    if (!data?.id) return;
    const tab = window.open("", "_blank");
    pdf.mutate(data.id, {
      onSuccess: (blob) => {
        const url = URL.createObjectURL(blob);
        if (tab) tab.location.href = url;
        else saveFile({ blob, fileName: pdfName() });
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      onError: () => tab?.close(),
    });
  };
  const downloadPdf = () => {
    if (!data?.id) return;
    pdf.mutate(data.id, {
      onSuccess: (blob) => saveFile({ blob, fileName: pdfName() }),
    });
  };

  const onMenu: MenuProps["onClick"] = ({ key }) => {
    if (key === "copy") confirmCopy();
    else if (key === "pdf") openPdf();
    else if (key === "download") downloadPdf();
    else if (key === "print") window.print();
    else if (key === "cancel") setCancelling(true);
    else if (key === "delete") confirmDelete();
  };

  const title = data ? (data.number ?? `Draft ${name}`) : type.name;
  const isPayment = data?.type === "RV" || data?.type === "PV";
  const foreign = Boolean(data && isForeign(data.currency, baseCurrency));
  const exchangeDifference = toSignedMinor(data?.exchangeDifference ?? "0");
  const changed =
    data && data.version > 1 && data.updatedBy && data.updatedAt ? data : null;

  return (
    <div className="voucher-detail-page">
      {data && (
        <div className="voucher-detail-print-head" aria-hidden="true">
          <Typography.Text strong>
            {activeBranch?.company.name ?? ""}
          </Typography.Text>
          <Typography.Text type="secondary">
            {activeBranch ? `${activeBranch.name} branch · ` : ""}
            {data.typeName}
          </Typography.Text>
        </div>
      )}
      <PageHeader
        eyebrow={type.plural}
        title={title}
        tags={data && <VoucherStatusTag status={status} />}
        documentTitle={data?.number ?? `Draft ${name}`}
        actions={
          data && (
            <div className="voucher-detail-actions">
              {actions.post && (
                <Button
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={confirmPost}
                  loading={post.isPending}
                >
                  {makerChecker ? "Approve and post" : "Post"}
                </Button>
              )}
              {actions.edit && (
                <Button
                  icon={<EditOutlined />}
                  onClick={() => setEditing(true)}
                >
                  Edit
                </Button>
              )}
              <Dropdown
                menu={{ items: menuItems, onClick: onMenu }}
                trigger={["click"]}
                placement="bottomRight"
              >
                <Button
                  icon={<MoreOutlined />}
                  loading={copy.isPending || remove.isPending || pdf.isPending}
                >
                  More
                </Button>
              </Dropdown>
            </div>
          )
        }
      />

      {!data ? (
        <div className="voucher-detail-panel">
          <Skeleton active paragraph={{ rows: 6 }} />
        </div>
      ) : (
        <>
          {data.cancellation && (
            <Alert
              type="error"
              showIcon
              icon={<StopOutlined />}
              className="voucher-detail-cancelled"
              title={`Cancelled${data.cancellation.at ? ` ${formatDateTime(data.cancellation.at)}` : ""}${data.cancellation.by ? ` by ${data.cancellation.by.name}` : ""}`}
              description={
                <>
                  <Typography.Text strong>Reason:</Typography.Text>{" "}
                  {data.cancellation.reason}. Each ledger row was reversed, so
                  its balances are back to what they were. The number stays
                  used.
                </>
              }
            />
          )}

          {actions.selfApproval && (
            <Alert
              type="info"
              showIcon
              icon={<HourglassOutlined />}
              title="Waiting for approval"
              description="You created or last edited this draft. Approval is on for this company, so another user with posting rights must post it."
            />
          )}

          <Segmented
            value={tab}
            onChange={(value) => setTab(String(value))}
            options={[
              { value: "details", label: "Details" },
              { value: "history", label: "History" },
            ]}
            className="voucher-detail-tabs"
            aria-label="Voucher sections"
          />

          {tab === "history" ? (
            <section className="voucher-detail-panel">
              <VoucherHistory voucherId={data.id ?? ""} />
            </section>
          ) : (
            <>
              <section className="voucher-detail-panel">
                <div className="voucher-detail-grid">
                  <Detail label="Number">
                    <VoucherNumber number={data.number} size="large" />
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
                        <Typography.Text strong>
                          {data.party.name}
                        </Typography.Text>
                      )}
                    </Detail>
                  )}
                  {data.cashBankAccount && (
                    <Detail
                      label={data.type === "RV" ? "Received into" : "Paid from"}
                    >
                      <Typography.Text>
                        {data.cashBankAccount.code} ·{" "}
                        {data.cashBankAccount.name}
                      </Typography.Text>
                    </Detail>
                  )}
                  {foreign && (
                    <Detail label="Currency">
                      <Typography.Text>
                        {data.currency}
                        <Typography.Text type="secondary">
                          {" · "}1 {data.currency} = {data.exchangeRate}{" "}
                          {baseCurrency}
                        </Typography.Text>
                      </Typography.Text>
                    </Detail>
                  )}
                  {isPayment && (
                    <Detail label="Amount">
                      <div className="list-cell-main">
                        <Typography.Text
                          strong
                          className="voucher-detail-amount"
                        >
                          {foreign && `${data.currency} `}
                          {formatAmount(data.totals.total)}
                        </Typography.Text>
                        {foreign && (
                          <Typography.Text
                            type="secondary"
                            className="list-cell-sub"
                          >
                            {baseCurrency} {formatAmount(data.baseTotals.total)}
                          </Typography.Text>
                        )}
                      </div>
                    </Detail>
                  )}
                  {exchangeDifference !== null && exchangeDifference !== 0n && (
                    <Detail
                      label={
                        exchangeDifference > 0n
                          ? "Exchange gain"
                          : "Exchange loss"
                      }
                    >
                      <Typography.Text className="voucher-detail-amount">
                        {baseCurrency}{" "}
                        {formatAmount(
                          fromMinor(
                            exchangeDifference < 0n
                              ? -exchangeDifference
                              : exchangeDifference,
                          ),
                        )}
                      </Typography.Text>
                    </Detail>
                  )}
                  <Detail label="Reference">
                    <Typography.Text>{data.reference || "—"}</Typography.Text>
                  </Detail>
                  <Detail label="Created by">
                    <Typography.Text>
                      {data.createdBy?.name ?? "—"}
                      <Typography.Text type="secondary">
                        {" · "}
                        {formatDateTime(data.createdAt)}
                      </Typography.Text>
                    </Typography.Text>
                  </Detail>
                  {data.postedBy && (
                    <Detail label="Posted by">
                      <Typography.Text>
                        {data.postedBy.name}
                        <Typography.Text type="secondary">
                          {" · "}
                          {formatDateTime(data.postedAt)}
                        </Typography.Text>
                      </Typography.Text>
                    </Detail>
                  )}
                  {changed && (
                    <Detail label="Last changed by">
                      <Typography.Text>
                        {changed.updatedBy?.name}
                        <Typography.Text type="secondary">
                          {" · "}
                          {formatDateTime(changed.updatedAt)} · version{" "}
                          {changed.version}
                        </Typography.Text>
                      </Typography.Text>
                    </Detail>
                  )}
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
                  <TotalsBlock voucher={data} baseCurrency={baseCurrency} />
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

              {data.settlement && data.status !== "draft" && (
                <SettlementPanel voucher={data} />
              )}
              {isPayment && (
                <AllocationsPanel voucher={data} baseCurrency={baseCurrency} />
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
                      : data.status === "cancelled"
                        ? "Written, then reversed"
                        : "Written to the ledger when it's posted"}
                  </Typography.Text>
                </div>
                <LedgerRows {...data.ledger} />
              </section>
            </>
          )}

          {actions.edit && (
            <VoucherFormDrawer
              type={type}
              voucher={data}
              open={editing}
              onClose={() => setEditing(false)}
            />
          )}
          {actions.cancel && (
            <CancelVoucherModal
              voucher={data}
              open={cancelling}
              onClose={() => setCancelling(false)}
            />
          )}
        </>
      )}
    </div>
  );
};

export default VoucherDetailPage;
