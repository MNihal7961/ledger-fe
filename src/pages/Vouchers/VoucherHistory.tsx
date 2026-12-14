import { Button, Result, Skeleton, Typography } from "antd";
import type { FC } from "react";
import ChangesTable from "../../components/audit/ChangesTable.tsx";
import { AUDIT_ACTION_INFO } from "../../config/auditActions.tsx";
import { useVoucherHistoryQuery } from "../../hooks/api/useAuditApi.ts";
import type { VoucherHistoryEntry } from "../../interface/audit.ts";
import { formatDateTime } from "../../utils/format.ts";
import { formatAmount } from "../../utils/money.ts";
import "./VoucherHistory.scss";

/** What the voucher looked like when it was first saved: who for, how much. */
const summary = (entry: VoucherHistoryEntry) => {
  const after = entry.after;
  if (!after) return null;
  return [after.party, `Total ${formatAmount(after.totals.total)}`]
    .filter(Boolean)
    .join(" · ");
};

const Entry: FC<{ entry: VoucherHistoryEntry }> = ({ entry }) => {
  const info = AUDIT_ACTION_INFO[entry.action];
  const isNew = entry.before === null && entry.after !== null;
  const note =
    entry.action === "voucher.cancel" && entry.note
      ? `Reason: ${entry.note}`
      : entry.note;

  return (
    <li className="voucher-history-entry">
      <div
        className={`voucher-history-icon voucher-history-${info.tone}`}
        aria-hidden="true"
      >
        {info.icon}
      </div>
      <div className="voucher-history-body">
        <div className="voucher-history-head">
          <Typography.Text strong>{info.verb}</Typography.Text>
          <Typography.Text type="secondary">
            {entry.user ? `by ${entry.user.name}` : "by an unknown user"}
            {" · "}
            <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
          </Typography.Text>
        </div>
        {note && (
          <Typography.Text className="voucher-history-note">
            {note}
          </Typography.Text>
        )}
        {isNew && (
          <Typography.Text type="secondary">{summary(entry)}</Typography.Text>
        )}
        {entry.changes.length > 0 ? (
          <ChangesTable changes={entry.changes} />
        ) : (
          entry.action === "voucher.update" && (
            <Typography.Text type="secondary">
              Saved with no changes.
            </Typography.Text>
          )
        )}
        {entry.ipAddress && (
          <Typography.Text type="secondary" className="voucher-history-ip">
            From {entry.ipAddress}
          </Typography.Text>
        )}
      </div>
    </li>
  );
};

/**
 * A voucher's history, oldest first: who created, edited, posted or cancelled it,
 * when, from where, and what each edit changed.
 */
const VoucherHistory: FC<{ voucherId: string }> = ({ voucherId }) => {
  const history = useVoucherHistoryQuery(voucherId);

  if (history.isError) {
    return (
      <Result
        status="error"
        title="Couldn't load the history"
        subTitle={history.error.message}
        extra={<Button onClick={() => history.refetch()}>Try again</Button>}
      />
    );
  }
  if (!history.data) return <Skeleton active paragraph={{ rows: 5 }} />;

  const entries = history.data.history;
  if (entries.length === 0) {
    return (
      <Typography.Text type="secondary">
        No history recorded for this voucher.
      </Typography.Text>
    );
  }
  return (
    <ol className="voucher-history" aria-label="Voucher history">
      {entries.map((entry) => (
        <Entry key={entry.id} entry={entry} />
      ))}
    </ol>
  );
};

export default VoucherHistory;
