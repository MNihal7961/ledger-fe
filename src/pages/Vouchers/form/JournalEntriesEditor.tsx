import {
  CheckCircleFilled,
  DeleteOutlined,
  PlusOutlined,
  WarningFilled,
} from "@ant-design/icons";
import {
  Button,
  Form,
  Input,
  Select,
  Tooltip,
  Typography,
  type FormInstance,
} from "antd";
import { useMemo, type FC } from "react";
import { ACCOUNT_GROUPS } from "../../../config/masters.ts";
import type { Account, Party } from "../../../interface/master.ts";
import { formatAmount, isValidAmount } from "../../../utils/money.ts";
import { fromMinor, sumJournal, toMinor } from "../../../utils/voucherMath.ts";
import {
  emptyEntry,
  type EntryFormValues,
  type VoucherFormValues,
} from "./voucherForm.ts";

/** Control accounts: a row on one of these must name a party of that kind. */
const CONTROL_PARTY: Record<string, "customer" | "supplier"> = {
  CUSTOMERS: "customer",
  SUPPLIERS: "supplier",
};

interface JournalEntriesEditorProps {
  form: FormInstance<VoucherFormValues>;
  accounts: Account[];
  customers: Party[];
  suppliers: Party[];
  loading: boolean;
  disabled: boolean;
}

const money = (minor: bigint) =>
  formatAmount(fromMinor(minor < 0n ? -minor : minor));

/** A journal's rows: account, party where needed, and a debit or a credit. */
const JournalEntriesEditor: FC<JournalEntriesEditorProps> = ({
  form,
  accounts,
  customers,
  suppliers,
  loading,
  disabled,
}) => {
  const entries: EntryFormValues[] = Form.useWatch("entries", form) ?? [];
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  );
  const sums = sumJournal(entries);

  // Active accounts under their group headings, as in the chart of accounts.
  const accountOptions = ACCOUNT_GROUPS.map((group) => ({
    label: group.plural,
    title: group.plural,
    options: accounts
      .filter((account) => account.isActive && account.group === group.value)
      .map((account) => ({
        value: account.id,
        label: `${account.code} · ${account.name}`,
      })),
  })).filter((group) => group.options.length > 0);

  const partyKind = (accountId?: string) => {
    const key = accountId ? accountById.get(accountId)?.systemKey : null;
    return key ? CONTROL_PARTY[key] : undefined;
  };

  return (
    <Form.List name="entries">
      {(fields, { add, remove }) => (
        <div className="journal-entries">
          <div
            className="journal-entries-row journal-entries-head"
            aria-hidden="true"
          >
            <Typography.Text type="secondary">Account</Typography.Text>
            <Typography.Text type="secondary">Party</Typography.Text>
            <Typography.Text type="secondary">Description</Typography.Text>
            <Typography.Text type="secondary" className="voucher-lines-num">
              Debit
            </Typography.Text>
            <Typography.Text type="secondary" className="voucher-lines-num">
              Credit
            </Typography.Text>
            <span />
          </div>

          {fields.map(({ key, name }, index) => {
            const kind = partyKind(entries[index]?.accountId);
            const parties =
              kind === "customer"
                ? customers
                : kind === "supplier"
                  ? suppliers
                  : [];
            return (
              <div key={key} className="journal-entries-row" data-entry={index}>
                <Form.Item
                  name={[name, "accountId"]}
                  label="Account"
                  className="voucher-lines-cell journal-entries-account"
                  rules={[{ required: true, message: "Pick an account" }]}
                >
                  <Select
                    showSearch={{ optionFilterProp: "label" }}
                    placeholder="Search accounts"
                    options={accountOptions}
                    loading={loading}
                    disabled={disabled}
                    // A different account may not take a party (or the same kind).
                    onChange={() =>
                      form.setFieldValue(["entries", name, "partyId"], null)
                    }
                    aria-label={`Row ${index + 1} account`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "partyId"]}
                  label="Party"
                  className="voucher-lines-cell journal-entries-party"
                  rules={[
                    {
                      required: Boolean(kind),
                      message: `Pick the ${kind ?? "party"}`,
                    },
                  ]}
                >
                  <Select
                    showSearch={{ optionFilterProp: "label" }}
                    placeholder={kind ? `Pick a ${kind}` : "Not needed"}
                    options={parties.map((party) => ({
                      value: party.id,
                      label: `${party.code} · ${party.name}`,
                    }))}
                    disabled={disabled || !kind}
                    allowClear
                    aria-label={`Row ${index + 1} party`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "description"]}
                  label="Description"
                  className="voucher-lines-cell journal-entries-description"
                  rules={[{ max: 200, message: "At most 200 characters" }]}
                >
                  <Input
                    placeholder="Optional"
                    aria-label={`Row ${index + 1} description`}
                  />
                </Form.Item>
                {(["debit", "credit"] as const).map((side) => (
                  <Form.Item
                    key={side}
                    name={[name, side]}
                    label={side === "debit" ? "Debit" : "Credit"}
                    className={`voucher-lines-cell journal-entries-${side}`}
                    dependencies={[
                      ["entries", name, side === "debit" ? "credit" : "debit"],
                    ]}
                    rules={[
                      ({ getFieldValue }) => ({
                        validator: (_, value: string) => {
                          if (value && !isValidAmount(value)) {
                            return Promise.reject(
                              new Error("Up to 2 decimals"),
                            );
                          }
                          // Reported once per row, under the debit.
                          if (side === "credit") return Promise.resolve();
                          const other: string =
                            getFieldValue(["entries", name, "credit"]) ?? "";
                          const hasDebit = (toMinor(value ?? "") ?? 0n) > 0n;
                          const hasCredit = (toMinor(other) ?? 0n) > 0n;
                          return hasDebit !== hasCredit
                            ? Promise.resolve()
                            : Promise.reject(
                                new Error("Enter a debit or a credit"),
                              );
                        },
                      }),
                    ]}
                  >
                    <Input
                      inputMode="decimal"
                      className="journal-entries-amount"
                      // A row is one side only: typing a debit clears the credit.
                      onChange={(event) => {
                        if (event.target.value) {
                          form.setFieldValue(
                            [
                              "entries",
                              name,
                              side === "debit" ? "credit" : "debit",
                            ],
                            "",
                          );
                        }
                      }}
                      aria-label={`Row ${index + 1} ${side}`}
                    />
                  </Form.Item>
                ))}
                <div className="voucher-lines-cell voucher-lines-remove">
                  <Tooltip title="Remove row">
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                      disabled={disabled || fields.length <= 2}
                      aria-label={`Remove row ${index + 1}`}
                    />
                  </Tooltip>
                </div>
              </div>
            );
          })}

          <div className="journal-entries-row journal-entries-totals">
            <Button
              icon={<PlusOutlined />}
              onClick={() => add(emptyEntry())}
              disabled={disabled}
            >
              Add row
            </Button>
            <div className="journal-entries-balance" role="status">
              {sums.debit === 0n && sums.credit === 0n ? (
                <Typography.Text type="secondary">
                  Enter the amounts
                </Typography.Text>
              ) : sums.difference === 0n ? (
                <Typography.Text className="journal-entries-balanced">
                  <CheckCircleFilled /> Balanced
                </Typography.Text>
              ) : (
                <Typography.Text type="danger">
                  <WarningFilled />{" "}
                  {sums.difference > 0n ? "Debits" : "Credits"} are{" "}
                  {money(sums.difference)} higher
                </Typography.Text>
              )}
            </div>
            <div className="voucher-lines-num journal-entries-sum">
              <Typography.Text type="secondary" className="voucher-lines-label">
                Total debit
              </Typography.Text>
              <Typography.Text strong className="voucher-lines-value">
                {money(sums.debit)}
              </Typography.Text>
            </div>
            <div className="voucher-lines-num journal-entries-sum">
              <Typography.Text type="secondary" className="voucher-lines-label">
                Total credit
              </Typography.Text>
              <Typography.Text strong className="voucher-lines-value">
                {money(sums.credit)}
              </Typography.Text>
            </div>
            <span />
          </div>
        </div>
      )}
    </Form.List>
  );
};

export default JournalEntriesEditor;
