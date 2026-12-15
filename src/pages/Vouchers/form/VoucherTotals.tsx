import { Form, Input, Typography, type FormInstance } from "antd";
import type { FC } from "react";
import type { Tax } from "../../../interface/master.ts";
import { toBaseMinor } from "../../../utils/currency.ts";
import { formatAmount } from "../../../utils/money.ts";
import {
  calculateLine,
  fromMinor,
  sumLines,
  toSignedMinor,
  type LineAmounts,
} from "../../../utils/voucherMath.ts";
import {
  isValidRoundOff,
  type LineFormValues,
  type VoucherFormValues,
} from "./voucherForm.ts";

const money = (minor: bigint) => formatAmount(fromMinor(minor));

/**
 * An item voucher's totals: the sum of its rounded lines (exactly as the server
 * adds them), with the optional round off to the payable total.
 */
const VoucherTotals: FC<{
  form: FormInstance<VoucherFormValues>;
  taxes: Tax[];
  /** A foreign party's voucher: totals are in its currency, shown in the base too. */
  foreign?: { currency: string; baseCurrency: string; rate: string };
}> = ({ form, taxes, foreign }) => {
  const lines: LineFormValues[] = Form.useWatch("lines", form) ?? [];
  const roundOffText: string = Form.useWatch("roundOff", form) ?? "";
  const rateOf = new Map(taxes.map((tax) => [tax.id, String(tax.rate)]));

  const calculated = lines.map((line) => {
    const taxRate = line?.taxId ? rateOf.get(line.taxId) : undefined;
    return line && taxRate !== undefined
      ? calculateLine({
          qty: line.qty ?? "",
          rate: line.rate ?? "",
          discountPercent: line.discountPercent ?? "",
          taxRate,
        })
      : null;
  });
  const ready = calculated.filter((line): line is LineAmounts => line !== null);
  const roundOff =
    roundOffText.trim() && isValidRoundOff(roundOffText)
      ? (toSignedMinor(roundOffText) ?? 0n)
      : 0n;
  const totals = sumLines(ready, roundOff);
  const incomplete = calculated.length - ready.length;
  const baseTotal = foreign ? toBaseMinor(totals.total, foreign.rate) : null;

  return (
    <div className="voucher-totals">
      <div className="voucher-totals-row">
        <Typography.Text type="secondary">Amount</Typography.Text>
        <Typography.Text className="voucher-totals-value">
          {money(totals.amount)}
        </Typography.Text>
      </div>
      <div className="voucher-totals-row">
        <Typography.Text type="secondary">Discount</Typography.Text>
        <Typography.Text className="voucher-totals-value">
          {totals.discount > 0n ? `− ${money(totals.discount)}` : money(0n)}
        </Typography.Text>
      </div>
      <div className="voucher-totals-row">
        <Typography.Text type="secondary">Net</Typography.Text>
        <Typography.Text className="voucher-totals-value">
          {money(totals.net)}
        </Typography.Text>
      </div>
      <div className="voucher-totals-row">
        <Typography.Text type="secondary">VAT</Typography.Text>
        <Typography.Text className="voucher-totals-value">
          {money(totals.vat)}
        </Typography.Text>
      </div>
      <div className="voucher-totals-row voucher-totals-roundoff">
        <Typography.Text type="secondary">Round off</Typography.Text>
        <Form.Item
          name="roundOff"
          noStyle={false}
          className="voucher-totals-roundoff-field"
          rules={[
            {
              validator: (_, value: string) =>
                !value || isValidRoundOff(value)
                  ? Promise.resolve()
                  : Promise.reject(new Error("−0.99 to 0.99")),
            },
          ]}
        >
          <Input
            inputMode="decimal"
            placeholder="0.00"
            aria-label="Round off"
            className="voucher-totals-input"
          />
        </Form.Item>
      </div>
      <div className="voucher-totals-row voucher-totals-total">
        <Typography.Text strong>
          {foreign ? `Total (${foreign.currency})` : "Total"}
        </Typography.Text>
        <Typography.Text
          strong
          className="voucher-totals-value"
          data-testid="voucher-total"
        >
          {money(totals.total)}
        </Typography.Text>
      </div>
      {foreign && (
        <div className="voucher-totals-row voucher-totals-base">
          <Typography.Text type="secondary">
            In {foreign.baseCurrency}
            {baseTotal !== null ? ` at ${foreign.rate.trim()}` : ""}
          </Typography.Text>
          <Typography.Text
            type="secondary"
            className="voucher-totals-value"
            data-testid="voucher-base-total"
          >
            {baseTotal !== null ? money(baseTotal) : "Enter the rate"}
          </Typography.Text>
        </div>
      )}
      {incomplete > 0 && (
        <Typography.Text type="secondary" className="voucher-totals-note">
          {incomplete === 1
            ? "1 line isn't complete yet, so it isn't counted."
            : `${incomplete} lines aren't complete yet, so they aren't counted.`}
        </Typography.Text>
      )}
    </div>
  );
};

export default VoucherTotals;
