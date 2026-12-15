import { CheckCircleFilled, WarningFilled } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import type { LedgerRow } from "../../interface/voucher.ts";
import { formatAmount } from "../../utils/money.ts";
import "./LedgerRows.scss";

interface LedgerRowsProps {
  rows: LedgerRow[];
  totalDebit: string;
  totalCredit: string;
}

/** "0.00" and friends: no amount on that side. Compared as text, never as a float. */
const isZero = (value: string) => /^-?0*(\.0*)?$/.test(value);

const Amount: FC<{ value: string }> = ({ value }) =>
  isZero(value) ? (
    <span className="ledger-rows-empty" aria-hidden="true" />
  ) : (
    <Typography.Text className="ledger-rows-amount">
      {formatAmount(value)}
    </Typography.Text>
  );

// Debits first, then credits, each in the server's order.
const debitsFirst = (rows: LedgerRow[]) => [
  ...rows.filter((row) => !isZero(row.debit)),
  ...rows.filter((row) => isZero(row.debit)),
];

const Row: FC<{ row: LedgerRow }> = ({ row }) => {
  const isCredit = !isZero(row.credit);
  return (
    <div
      className={`ledger-rows-row${row.isReversal ? " ledger-rows-reversal" : ""}`}
      role="row"
    >
      <div
        role="cell"
        className={`ledger-rows-account${isCredit ? " ledger-rows-account-credit" : ""}`}
      >
        <Typography.Text type="secondary" className="ledger-rows-side">
          {isCredit ? "Cr" : "Dr"}
        </Typography.Text>
        <div className="ledger-rows-names">
          <Typography.Text>
            {row.account
              ? `${row.account.code} · ${row.account.name}`
              : "Unknown account"}
          </Typography.Text>
          {row.party && (
            <Typography.Text type="secondary" className="ledger-rows-party">
              {row.party.name}
              {row.foreign &&
                ` · ${row.foreign.currency} ${formatAmount(isZero(row.foreign.debit) ? row.foreign.credit : row.foreign.debit)}`}
            </Typography.Text>
          )}
        </div>
      </div>
      <div role="cell" className="ledger-rows-num">
        <Amount value={row.debit} />
      </div>
      <div role="cell" className="ledger-rows-num">
        <Amount value={row.credit} />
      </div>
    </div>
  );
};

/**
 * The debit and credit rows a voucher posts: debits first, one row per account
 * (and party), with the two totals underneath. A cancelled voucher's reversing
 * rows follow under their own heading. Text only, nothing to edit.
 */
const LedgerRows: FC<LedgerRowsProps> = ({ rows, totalDebit, totalCredit }) => {
  const originals = debitsFirst(rows.filter((row) => !row.isReversal));
  const reversals = debitsFirst(rows.filter((row) => row.isReversal));
  const balanced = totalDebit === totalCredit;

  return (
    <div className="ledger-rows" role="table" aria-label="Ledger rows">
      <div className="ledger-rows-row ledger-rows-head" role="row">
        <Typography.Text type="secondary" role="columnheader">
          Account
        </Typography.Text>
        <Typography.Text
          type="secondary"
          role="columnheader"
          className="ledger-rows-num"
        >
          Debit
        </Typography.Text>
        <Typography.Text
          type="secondary"
          role="columnheader"
          className="ledger-rows-num"
        >
          Credit
        </Typography.Text>
      </div>

      {originals.map((row, index) => (
        <Row key={`o${index}`} row={row} />
      ))}
      {reversals.length > 0 && (
        <div className="ledger-rows-row ledger-rows-group" role="row">
          <Typography.Text type="secondary" role="cell">
            Reversed on cancellation
          </Typography.Text>
        </div>
      )}
      {reversals.map((row, index) => (
        <Row key={`r${index}`} row={row} />
      ))}

      <div className="ledger-rows-row ledger-rows-total" role="row">
        <div role="cell" className="ledger-rows-check">
          {balanced ? (
            <>
              <CheckCircleFilled className="ledger-rows-ok" />
              <Typography.Text>Balanced</Typography.Text>
            </>
          ) : (
            <>
              <WarningFilled className="ledger-rows-off" />
              <Typography.Text>Not balanced</Typography.Text>
            </>
          )}
        </div>
        <div role="cell" className="ledger-rows-num">
          <Typography.Text strong className="ledger-rows-amount">
            {formatAmount(totalDebit)}
          </Typography.Text>
        </div>
        <div role="cell" className="ledger-rows-num">
          <Typography.Text strong className="ledger-rows-amount">
            {formatAmount(totalCredit)}
          </Typography.Text>
        </div>
      </div>
    </div>
  );
};

export default LedgerRows;
