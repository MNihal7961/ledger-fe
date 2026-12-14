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

/**
 * The debit and credit rows a voucher posts: debits first, one row per account
 * (and party), with the two totals underneath. Text only, nothing to edit.
 */
const LedgerRows: FC<LedgerRowsProps> = ({ rows, totalDebit, totalCredit }) => {
  // Debits first, then credits, each in the server's order.
  const sorted = [
    ...rows.filter((row) => !isZero(row.debit)),
    ...rows.filter((row) => isZero(row.debit)),
  ];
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

      {sorted.map((row, index) => {
        const isCredit = !isZero(row.credit);
        return (
          <div key={index} className="ledger-rows-row" role="row">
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
                  <Typography.Text
                    type="secondary"
                    className="ledger-rows-party"
                  >
                    {row.party.name}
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
      })}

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
