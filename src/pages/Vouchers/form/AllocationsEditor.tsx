import { DeleteOutlined, ThunderboltOutlined } from "@ant-design/icons";
import {
  Button,
  Form,
  Input,
  Select,
  Skeleton,
  Typography,
  type FormInstance,
} from "antd";
import { useMemo, type FC } from "react";
import { useVoucherListQuery } from "../../../hooks/api/useVoucherApi.ts";
import type { VoucherListItem } from "../../../interface/voucher.ts";
import { formatCalendarDate } from "../../../utils/calendarDate.ts";
import { formatAmount, isValidAmount } from "../../../utils/money.ts";
import { fromMinor, toMinor } from "../../../utils/voucherMath.ts";
import {
  allocationLimit,
  allocationTotal,
  fillOldestFirst,
  type AllocationFormValues,
  type VoucherFormValues,
} from "./voucherForm.ts";

interface AllocationsEditorProps {
  form: FormInstance<VoucherFormValues>;
  /** RV pays sales invoices; PV pays purchase invoices. */
  type: "RV" | "PV";
  /** What the voucher being edited already put on each invoice, by invoice id. */
  saved: Map<string, string>;
  disabled: boolean;
}

const money = (minor: bigint) => formatAmount(fromMinor(minor));

/**
 * Which invoices a receipt or payment settles. Optional: the ledger is the same
 * either way; links only decide which invoices show as paid.
 */
const AllocationsEditor: FC<AllocationsEditorProps> = ({
  form,
  type,
  saved,
  disabled,
}) => {
  const partyId: string | undefined = Form.useWatch("partyId", form);
  const amount: string = Form.useWatch("amount", form) ?? "";
  const allocations: AllocationFormValues[] =
    Form.useWatch("allocations", form) ?? [];
  const partyWord = type === "RV" ? "customer" : "supplier";

  const invoices = useVoucherListQuery(
    {
      type: type === "RV" ? "SI" : "PI",
      status: "posted",
      partyId,
      sortBy: "date",
      order: "asc",
      page: 1,
      limit: 100,
    },
    Boolean(partyId),
  );

  // Each posted invoice with the most this voucher may put on it.
  const open = useMemo(
    () =>
      (partyId ? (invoices.data?.vouchers ?? []) : []).map((invoice) => ({
        invoice,
        limit: allocationLimit(invoice.outstanding, saved.get(invoice.id)),
      })),
    [invoices.data, partyId, saved],
  );
  const byId = useMemo(
    () => new Map(open.map((entry) => [entry.invoice.id, entry])),
    [open],
  );
  const chosen = new Set(allocations.map((row) => row.invoiceId));
  const addable = open.filter(
    (entry) => entry.limit > 0n && !chosen.has(entry.invoice.id),
  );

  const receipt = isValidAmount(amount.trim()) ? (toMinor(amount) ?? 0n) : 0n;
  const allocated = allocationTotal(allocations);
  const left = receipt - allocated;

  const label = (invoice: VoucherListItem) =>
    `${invoice.number} · ${formatCalendarDate(invoice.date)}`;

  if (!partyId) {
    return (
      <Typography.Text type="secondary">
        Pick the {partyWord} to see their open invoices.
      </Typography.Text>
    );
  }
  if (invoices.isPending) {
    return <Skeleton active paragraph={{ rows: 2 }} title={false} />;
  }
  if (open.every((entry) => entry.limit === 0n) && allocations.length === 0) {
    return (
      <Typography.Text type="secondary">
        This {partyWord} has no unpaid invoices. The whole amount stays on
        account.
      </Typography.Text>
    );
  }

  return (
    <Form.List name="allocations">
      {(fields, { add, remove }) => (
        <div className="allocations">
          {fields.map((field) => {
            const invoiceId = allocations[field.name]?.invoiceId;
            const entry = invoiceId ? byId.get(invoiceId) : undefined;
            const limit = entry?.limit ?? 0n;
            return (
              <div key={field.key} className="allocations-row">
                <Form.Item name={[field.name, "invoiceId"]} hidden>
                  <Input />
                </Form.Item>
                <div className="allocations-invoice">
                  <Typography.Text strong>
                    {entry ? entry.invoice.number : "Invoice"}
                  </Typography.Text>
                  <Typography.Text
                    type="secondary"
                    className="allocations-meta"
                  >
                    {entry
                      ? `${formatCalendarDate(entry.invoice.date)} · ${formatAmount(entry.invoice.total)} · ${money(limit)} payable`
                      : "No longer open for this party"}
                  </Typography.Text>
                </div>
                <Form.Item
                  name={[field.name, "amount"]}
                  className="allocations-amount"
                  rules={[
                    {
                      validator: (_, value: string = "") => {
                        const text = value.trim();
                        if (!text) return Promise.resolve();
                        if (!isValidAmount(text)) {
                          return Promise.reject(
                            new Error("Up to 2 decimals"),
                          );
                        }
                        if ((toMinor(text) ?? 0n) > limit) {
                          return Promise.reject(
                            new Error(`At most ${money(limit)}`),
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                >
                  <Input
                    inputMode="decimal"
                    placeholder="0.00"
                    aria-label={`Amount for ${entry?.invoice.number ?? "invoice"}`}
                  />
                </Form.Item>
                <Button
                  type="text"
                  icon={<DeleteOutlined />}
                  onClick={() => remove(field.name)}
                  disabled={disabled}
                  aria-label={`Remove ${entry?.invoice.number ?? "invoice"}`}
                  className="allocations-remove"
                />
              </div>
            );
          })}

          <div className="allocations-foot">
            {addable.length > 0 && (
              <Select
                value={null}
                placeholder="Add an invoice"
                showSearch={{ optionFilterProp: "label" }}
                disabled={disabled}
                onChange={(id: string) => {
                  const entry = byId.get(id);
                  if (!entry) return;
                  const room = left > 0n ? left : 0n;
                  add({
                    invoiceId: id,
                    amount: room > 0n
                      ? fromMinor(room < entry.limit ? room : entry.limit)
                      : "",
                  });
                }}
                options={addable.map((entry) => ({
                  value: entry.invoice.id,
                  label: `${label(entry.invoice)} · ${money(entry.limit)} payable`,
                }))}
                className="allocations-add"
                aria-label="Add an invoice"
              />
            )}
            <Button
              icon={<ThunderboltOutlined />}
              disabled={disabled || receipt === 0n}
              onClick={() =>
                form.setFieldValue(
                  "allocations",
                  fillOldestFirst(
                    fromMinor(receipt),
                    open.map((entry) => ({
                      id: entry.invoice.id,
                      limit: entry.limit,
                    })),
                  ),
                )
              }
            >
              Pay oldest first
            </Button>
          </div>

          <div className="allocations-summary" aria-live="polite">
            <Typography.Text type="secondary">
              {money(allocated)} of {money(receipt)} linked
            </Typography.Text>
            {left < 0n ? (
              <Typography.Text type="danger">
                {money(-left)} more than the {type === "RV" ? "receipt" : "payment"}
              </Typography.Text>
            ) : left > 0n ? (
              <Typography.Text type="secondary">
                {money(left)} on account
              </Typography.Text>
            ) : null}
          </div>
        </div>
      )}
    </Form.List>
  );
};

export default AllocationsEditor;
