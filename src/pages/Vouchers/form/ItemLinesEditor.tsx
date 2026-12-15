import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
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
import type { Item, Tax } from "../../../interface/master.ts";
import { foreignPrice } from "../../../utils/currency.ts";
import { formatAmount, isValidAmount } from "../../../utils/money.ts";
import { calculateLine, fromMinor } from "../../../utils/voucherMath.ts";
import {
  emptyLine,
  isValidPercent,
  isValidQuantity,
  type LineFormValues,
  type VoucherFormValues,
} from "./voucherForm.ts";

interface ItemLinesEditorProps {
  form: FormInstance<VoucherFormValues>;
  items: Item[];
  taxes: Tax[];
  /** A foreign party's currency: rates are typed in it. */
  currency?: string;
  /** With currency: the voucher's rate, to turn item prices into that currency. */
  exchangeRate?: string;
  loading: boolean;
  disabled: boolean;
}

const money = (minor: bigint) => formatAmount(fromMinor(minor));

/**
 * The voucher's item lines: item, quantity, rate, discount and VAT per line, with
 * the line's amount and total worked out as you type (exactly, as the server does).
 */
const ItemLinesEditor: FC<ItemLinesEditorProps> = ({
  form,
  items,
  taxes,
  currency,
  exchangeRate,
  loading,
  disabled,
}) => {
  const lines: LineFormValues[] = Form.useWatch("lines", form) ?? [];
  const itemById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );
  const taxById = useMemo(
    () => new Map(taxes.map((tax) => [tax.id, tax])),
    [taxes],
  );

  const itemOptions = items
    .filter((item) => item.isActive)
    .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` }));

  // Active taxes, plus any inactive one a line still uses.
  const taxOptions = (current?: string) =>
    taxes
      .filter((tax) => tax.isActive || tax.id === current)
      .map((tax) => ({ value: tax.id, label: `${tax.name}` }));

  // Picking an item fills in its price and VAT; they can still be changed. Prices
  // are in the base currency: a foreign party's line gets the price at the rate,
  // or stays empty (the server converts it) until there is a rate.
  const handleItemChange = (index: number, itemId: string) => {
    const item = itemById.get(itemId);
    if (!item) return;
    const tax =
      item.tax && taxById.get(item.tax.id)?.isActive ? item.tax.id : undefined;
    form.setFieldValue(
      ["lines", index, "rate"],
      currency
        ? (foreignPrice(item.price, exchangeRate ?? "") ?? "")
        : item.price,
    );
    form.setFieldValue(
      ["lines", index, "taxId"],
      tax ?? taxes.find((t) => t.isActive)?.id,
    );
  };

  return (
    <Form.List
      name="lines"
      rules={[
        {
          validator: (_, value: unknown[] | undefined) =>
            value && value.length > 0
              ? Promise.resolve()
              : Promise.reject(new Error("Add at least one line")),
        },
      ]}
    >
      {(fields, { add, remove }, { errors }) => (
        <div className="voucher-lines">
          <div
            className="voucher-lines-row voucher-lines-head"
            aria-hidden="true"
          >
            <Typography.Text type="secondary">Item</Typography.Text>
            <Typography.Text type="secondary">Qty</Typography.Text>
            <Typography.Text type="secondary">
              {currency ? `Rate (${currency})` : "Rate"}
            </Typography.Text>
            <Typography.Text type="secondary">Disc %</Typography.Text>
            <Typography.Text type="secondary">VAT</Typography.Text>
            <Typography.Text type="secondary" className="voucher-lines-num">
              Amount
            </Typography.Text>
            <Typography.Text type="secondary" className="voucher-lines-num">
              Total
            </Typography.Text>
            <span />
          </div>

          {fields.map(({ key, name }, index) => {
            const line = lines[index];
            const tax = line?.taxId ? taxById.get(line.taxId) : undefined;
            const result =
              line && tax
                ? calculateLine({
                    qty: line.qty ?? "",
                    rate: line.rate ?? "",
                    discountPercent: line.discountPercent ?? "",
                    taxRate: String(tax.rate),
                  })
                : null;

            return (
              <div key={key} className="voucher-lines-row" data-line={index}>
                <Form.Item
                  name={[name, "itemId"]}
                  label="Item"
                  className="voucher-lines-cell voucher-lines-item"
                  rules={[{ required: true, message: "Pick an item" }]}
                >
                  <Select
                    showSearch={{ optionFilterProp: "label" }}
                    placeholder="Search items"
                    options={itemOptions}
                    loading={loading}
                    disabled={disabled}
                    onChange={(value: string) => handleItemChange(index, value)}
                    aria-label={`Line ${index + 1} item`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "qty"]}
                  label="Qty"
                  className="voucher-lines-cell voucher-lines-qty"
                  rules={[
                    { required: true, message: "Enter a quantity" },
                    {
                      validator: (_, value: string) =>
                        !value || isValidQuantity(value)
                          ? Promise.resolve()
                          : Promise.reject(
                              new Error("Above 0, up to 3 decimals"),
                            ),
                    },
                  ]}
                >
                  <Input
                    inputMode="decimal"
                    aria-label={`Line ${index + 1} quantity`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "rate"]}
                  label="Rate"
                  className="voucher-lines-cell voucher-lines-rate"
                  rules={[
                    {
                      validator: (_, value: string) =>
                        !value || isValidAmount(value)
                          ? Promise.resolve()
                          : Promise.reject(new Error("Up to 2 decimals")),
                    },
                  ]}
                >
                  <Input
                    inputMode="decimal"
                    placeholder="Item price"
                    aria-label={`Line ${index + 1} rate`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "discountPercent"]}
                  label="Disc %"
                  className="voucher-lines-cell voucher-lines-discount"
                  rules={[
                    {
                      validator: (_, value: string) =>
                        !value || isValidPercent(value)
                          ? Promise.resolve()
                          : Promise.reject(new Error("0 to 100")),
                    },
                  ]}
                >
                  <Input
                    inputMode="decimal"
                    placeholder="0"
                    aria-label={`Line ${index + 1} discount percent`}
                  />
                </Form.Item>
                <Form.Item
                  name={[name, "taxId"]}
                  label="VAT"
                  className="voucher-lines-cell voucher-lines-tax"
                  rules={[{ required: true, message: "Pick a VAT rate" }]}
                >
                  <Select
                    options={taxOptions(line?.taxId)}
                    placeholder="VAT"
                    disabled={disabled}
                    aria-label={`Line ${index + 1} VAT`}
                  />
                </Form.Item>
                <div className="voucher-lines-cell voucher-lines-num voucher-lines-amount">
                  <Typography.Text
                    type="secondary"
                    className="voucher-lines-label"
                  >
                    Amount
                  </Typography.Text>
                  <Typography.Text className="voucher-lines-value">
                    {result ? money(result.amount) : "—"}
                  </Typography.Text>
                </div>
                <div className="voucher-lines-cell voucher-lines-num voucher-lines-total">
                  <Typography.Text
                    type="secondary"
                    className="voucher-lines-label"
                  >
                    Total
                  </Typography.Text>
                  {result ? (
                    <Tooltip
                      title={
                        <div className="voucher-lines-breakdown">
                          <div>Amount {money(result.amount)}</div>
                          <div>− Discount {money(result.discount)}</div>
                          <div>= Net {money(result.net)}</div>
                          <div>
                            + VAT {tax?.rate}% {money(result.vat)}
                          </div>
                        </div>
                      }
                    >
                      <Typography.Text strong className="voucher-lines-value">
                        {money(result.total)}
                      </Typography.Text>
                    </Tooltip>
                  ) : (
                    <Typography.Text type="secondary">—</Typography.Text>
                  )}
                </div>
                <div className="voucher-lines-cell voucher-lines-remove">
                  <Tooltip title="Remove line">
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                      disabled={disabled || fields.length === 1}
                      aria-label={`Remove line ${index + 1}`}
                    />
                  </Tooltip>
                </div>
              </div>
            );
          })}

          <div className="voucher-lines-foot">
            <Button
              icon={<PlusOutlined />}
              onClick={() => add(emptyLine())}
              disabled={disabled}
            >
              Add line
            </Button>
            <Form.ErrorList errors={errors} />
          </div>
        </div>
      )}
    </Form.List>
  );
};

export default ItemLinesEditor;
