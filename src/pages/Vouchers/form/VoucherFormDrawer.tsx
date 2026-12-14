import { CheckOutlined, DeleteOutlined, SaveOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  DatePicker,
  Drawer,
  Form,
  Grid,
  Input,
  Select,
  Skeleton,
  Typography,
} from "antd";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type FC,
  type Ref,
} from "react";
import { useNavigate } from "react-router";
import PeriodStatusAlert from "../../../components/period/PeriodStatusAlert.tsx";
import LedgerRows from "../../../components/voucher/LedgerRows.tsx";
import VoucherNumber from "../../../components/voucher/VoucherNumber.tsx";
import VoucherTypeTag from "../../../components/voucher/VoucherTypeTag.tsx";
import type { VoucherTypeInfo } from "../../../config/voucherTypes.tsx";
import {
  useAccountsQuery,
  useItemsQuery,
  usePartiesQuery,
  useTaxesQuery,
} from "../../../hooks/api/useMasterApi.ts";
import {
  useCreateVoucherMutation,
  useNextVoucherNumberQuery,
  useVoucherPreviewQuery,
} from "../../../hooks/api/useVoucherApi.ts";
import { useConfirmDialog } from "../../../hooks/useConfirmDialog.tsx";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue.ts";
import { usePermission } from "../../../hooks/usePermission.ts";
import type { VoucherInput } from "../../../interface/voucher.ts";
import { ApiError } from "../../../services/api/ApiError.ts";
import { fromDayjs } from "../../../utils/calendarDate.ts";
import { fromMinor, sumJournal } from "../../../utils/voucherMath.ts";
import { splitFieldErrors, type NamePath } from "../../../utils/fieldPaths.ts";
import {
  errorScrollOptions,
  scrollToFirstError,
  validateForm,
} from "../../../utils/formErrors.ts";
import { readableMessage } from "../../../utils/readableMessage.ts";
import { formatAmount, isValidAmount } from "../../../utils/money.ts";
import ItemLinesEditor from "./ItemLinesEditor.tsx";
import JournalEntriesEditor from "./JournalEntriesEditor.tsx";
import VoucherTotals from "./VoucherTotals.tsx";
import {
  initialValues,
  kindOf,
  PARTY_TYPE,
  toVoucherInput,
  type VoucherFormValues,
} from "./voucherForm.ts";
import "./VoucherForm.scss";

const MASTER_LIMIT = 100;

/** Which server field paths the form shows under a field. */
const HEADER_FIELDS = new Set([
  "date",
  "partyId",
  "reference",
  "narration",
  "roundOff",
  "cashBankAccountId",
  "amount",
]);
const isFormField = (path: NamePath) =>
  path.length === 1
    ? HEADER_FIELDS.has(String(path[0]))
    : (path[0] === "lines" || path[0] === "entries") &&
      typeof path[1] === "number";

type SaveMode = "draft" | "post";

/** Lets the drawer's footer buttons save the form. */
interface VoucherFormHandle {
  save: (post: boolean) => void;
}

interface VoucherFormProps {
  type: VoucherTypeInfo;
  ref: Ref<VoucherFormHandle>;
  /** The first edit, so closing knows to ask. */
  onEdit: () => void;
  onSavingChange: (mode: SaveMode | null) => void;
}

/**
 * New voucher of one type. The user picks and types; the server numbers, calculates
 * and posts. Totals update as you type (same maths as the server), and the ledger
 * rows posting would write come from the server's preview.
 */
const VoucherForm: FC<VoucherFormProps> = ({
  type,
  ref,
  onEdit,
  onSavingChange,
}) => {
  const navigate = useNavigate();
  const kind = kindOf(type.code);
  const partyType = type.code === "JV" ? null : PARTY_TYPE[type.code];

  const [form] = Form.useForm<VoucherFormValues>();
  const create = useCreateVoucherMutation();
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const errorsRef = useRef<HTMLDivElement>(null);
  // Errors that belong to no field (an unbalanced journal, say): show where they are,
  // unless a field error is there to scroll to instead.
  useEffect(() => {
    const onAField = form
      .getFieldsError()
      .some((field) => field.errors.length > 0);
    if (formErrors.length > 0 && !onAField) {
      errorsRef.current?.scrollIntoView(errorScrollOptions());
    }
  }, [formErrors, form]);
  // Blocks a second save while the first is on its way (double clicks, Enter).
  const saving = useRef(false);

  const accounts = useAccountsQuery();
  const taxes = useTaxesQuery();
  const items = useItemsQuery({ page: 1, limit: MASTER_LIMIT, isActive: true });
  const customers = usePartiesQuery({
    type: "customer",
    page: 1,
    limit: MASTER_LIMIT,
    isActive: true,
  });
  const suppliers = usePartiesQuery({
    type: "supplier",
    page: 1,
    limit: MASTER_LIMIT,
    isActive: true,
  });
  const parties =
    (partyType === "customer" ? customers : suppliers).data?.parties ?? [];
  const cashBankAccounts = useMemo(
    () => (accounts.data ?? []).filter((a) => a.isCashBank && a.isActive),
    [accounts.data],
  );

  const values = Form.useWatch((all: VoucherFormValues) => all, {
    form,
    preserve: true,
  });
  const date = values?.date
    ? fromDayjs(values.date)
    : fromDayjs(initialValues(type.code).date);
  const nextNumber = useNextVoucherNumberQuery(type.code, date);

  // Default the cash/bank account to the first one (Cash) once accounts load.
  useEffect(() => {
    if (
      kind === "payment" &&
      !form.getFieldValue("cashBankAccountId") &&
      cashBankAccounts[0]
    ) {
      form.setFieldValue("cashBankAccountId", cashBankAccounts[0].id);
    }
  }, [kind, cashBankAccounts, form]);

  // The server's preview runs once typing pauses, and only on a complete enough voucher.
  const previewKey = JSON.stringify(
    values?.date ? toVoucherInput(type.code, values, { preview: true }) : null,
  );
  const debouncedKey = useDebouncedValue(previewKey, 400);
  const previewInput = useMemo(
    () => JSON.parse(debouncedKey) as VoucherInput | null,
    [debouncedKey],
  );
  const preview = useVoucherPreviewQuery(previewInput);
  const previewStale = previewKey !== debouncedKey || preview.isFetching;
  const creditLimit = preview.data?.creditLimit;

  const save = async (post: boolean) => {
    if (saving.current) return;
    setFormErrors([]);
    let checked: VoucherFormValues;
    try {
      checked = await validateForm(form);
    } catch {
      return;
    }
    const all: VoucherFormValues = { ...form.getFieldsValue(true), ...checked };
    if (kind === "journal") {
      const { difference } = sumJournal(all.entries);
      if (difference !== 0n) {
        setFormErrors([
          `Debits and credits must be equal: ${difference > 0n ? "debits" : "credits"} are ${formatAmount(fromMinor(difference < 0n ? -difference : difference))} higher.`,
        ]);
        return;
      }
    }
    const input = toVoucherInput(type.code, all, { post });
    if (!input) return;

    saving.current = true;
    onSavingChange(post ? "post" : "draft");
    try {
      const voucher = await create.mutateAsync(input);
      navigate(`${type.path}/${voucher.id}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        const { onFields, other } = splitFieldErrors(
          err.fields,
          isFormField,
          readableMessage,
        );
        form.setFields(onFields as Parameters<typeof form.setFields>[0]);
        scrollToFirstError(form);
        setFormErrors(
          onFields.length === 0 && other.length === 0
            ? [readableMessage(err.message)]
            : other,
        );
      }
    } finally {
      saving.current = false;
      onSavingChange(null);
    }
  };
  useImperativeHandle(ref, () => ({ save }));

  const busy = create.isPending;
  const mastersLoading =
    accounts.isPending ||
    taxes.isPending ||
    items.isPending ||
    customers.isPending;

  return (
    <Form<VoucherFormValues>
      form={form}
      name="voucher"
      layout="vertical"
      requiredMark="optional"
      initialValues={initialValues(type.code)}
      disabled={busy}
      // No submit on Enter: posting should never happen by accident.
      className="voucher-form"
      onValuesChange={() => {
        onEdit();
      }}
    >
      <div className="voucher-form-body">
        <section className="voucher-form-panel">
          <div className="voucher-form-number">
            <div className="voucher-form-number-main">
              <Typography.Text type="secondary" className="voucher-form-label">
                Voucher number
              </Typography.Text>
              {nextNumber.data ? (
                <VoucherNumber
                  number={nextNumber.data.nextNumber}
                  preview
                  size="large"
                />
              ) : nextNumber.isError ? (
                <Typography.Text type="danger">
                  No financial year covers this date
                </Typography.Text>
              ) : (
                <Skeleton.Input active size="small" />
              )}
            </div>
            <div className="voucher-form-number-meta">
              <VoucherTypeTag type={type.code} />
              {nextNumber.data && (
                <Typography.Text type="secondary">
                  FY {nextNumber.data.financialYear.code}
                </Typography.Text>
              )}
            </div>
            <Typography.Text
              type="secondary"
              className="voucher-form-number-note"
            >
              Assigned by the server when the voucher is posted; it can't be
              typed or changed. Drafts have no number yet.
            </Typography.Text>
          </div>

          <div className="voucher-form-grid">
            <Form.Item
              name="date"
              label="Date"
              rules={[{ required: true, message: "Pick the date" }]}
            >
              <DatePicker className="voucher-form-full" allowClear={false} />
            </Form.Item>

            {partyType && (
              <Form.Item
                name="partyId"
                label={partyType === "customer" ? "Customer" : "Supplier"}
                rules={[{ required: true, message: `Pick the ${partyType}` }]}
                extra={
                  creditLimit && !creditLimit.exceeded
                    ? `Balance ${formatAmount(creditLimit.balance)} · after this ${formatAmount(creditLimit.afterVoucher)} of a ${formatAmount(creditLimit.limit)} limit`
                    : undefined
                }
              >
                <Select
                  showSearch={{ optionFilterProp: "label" }}
                  placeholder={`Search ${partyType}s`}
                  loading={
                    partyType === "customer"
                      ? customers.isPending
                      : suppliers.isPending
                  }
                  options={parties.map((party) => ({
                    value: party.id,
                    label: `${party.code} · ${party.name}`,
                  }))}
                />
              </Form.Item>
            )}

            {kind === "payment" && (
              <>
                <Form.Item
                  name="cashBankAccountId"
                  label={type.code === "RV" ? "Received into" : "Paid from"}
                  rules={[
                    { required: true, message: "Pick a cash or bank account" },
                  ]}
                >
                  <Select
                    showSearch={{ optionFilterProp: "label" }}
                    loading={accounts.isPending}
                    options={cashBankAccounts.map((account) => ({
                      value: account.id,
                      label: `${account.code} · ${account.name}`,
                    }))}
                  />
                </Form.Item>
                <Form.Item
                  name="amount"
                  label="Amount"
                  rules={[
                    { required: true, message: "Enter the amount" },
                    {
                      validator: (_, value: string) =>
                        !value || (isValidAmount(value) && /[1-9]/.test(value))
                          ? Promise.resolve()
                          : Promise.reject(
                              new Error("Above 0, up to 2 decimals"),
                            ),
                    },
                  ]}
                >
                  <Input
                    inputMode="decimal"
                    placeholder="0.00"
                    className="voucher-form-amount"
                  />
                </Form.Item>
              </>
            )}

            <Form.Item
              name="reference"
              label="Reference"
              rules={[{ max: 50, message: "At most 50 characters" }]}
            >
              <Input placeholder="PO number, cheque no…" />
            </Form.Item>
          </div>

          <Form.Item
            name="narration"
            label="Narration"
            rules={[{ max: 500, message: "At most 500 characters" }]}
            className="voucher-form-narration"
          >
            <Input.TextArea
              autoSize={{ minRows: 1, maxRows: 4 }}
              placeholder="What it's for"
            />
          </Form.Item>

          <PeriodStatusAlert date={date} />
          {creditLimit?.exceeded && (
            <Alert
              type="warning"
              showIcon
              title={`Over the credit limit of ${formatAmount(creditLimit.limit)}`}
              description={`This invoice takes the balance from ${formatAmount(creditLimit.balance)} to ${formatAmount(creditLimit.afterVoucher)}. It can be saved as a draft, but posting will be refused.`}
            />
          )}
        </section>

        {kind === "item" && (
          <section className="voucher-form-panel">
            <Typography.Title level={5} className="voucher-form-panel-title">
              Items
            </Typography.Title>
            <ItemLinesEditor
              form={form}
              items={items.data?.items ?? []}
              taxes={taxes.data ?? []}
              loading={mastersLoading}
              disabled={busy}
            />
            {/* The foot of the invoice: totals right under the lines they add up. */}
            <div className="voucher-form-totals">
              <VoucherTotals form={form} taxes={taxes.data ?? []} />
            </div>
          </section>
        )}

        {kind === "journal" && (
          <section className="voucher-form-panel">
            <Typography.Title level={5} className="voucher-form-panel-title">
              Entries
            </Typography.Title>
            <JournalEntriesEditor
              form={form}
              accounts={accounts.data ?? []}
              customers={customers.data?.parties ?? []}
              suppliers={suppliers.data?.parties ?? []}
              loading={mastersLoading}
              disabled={busy}
            />
          </section>
        )}

        {formErrors.length > 0 && (
          <div ref={errorsRef}>
            <Alert
              type="error"
              showIcon
              title="The voucher wasn't saved"
              description={
                formErrors.length === 1 ? (
                  formErrors[0]
                ) : (
                  <ul className="voucher-form-errors">
                    {formErrors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                )
              }
            />
          </div>
        )}

        <section className="voucher-form-panel">
          <div className="voucher-form-panel-head">
            <Typography.Title level={5} className="voucher-form-panel-title">
              Ledger entries
            </Typography.Title>
            <Typography.Text
              type="secondary"
              className="voucher-form-panel-note"
            >
              {previewStale && previewInput
                ? "Updating…"
                : "What posting will write"}
            </Typography.Text>
          </div>
          {!previewInput ? (
            <Typography.Text type="secondary">
              {kind === "item"
                ? `Pick the ${partyType} and add an item to see the debits and credits.`
                : kind === "payment"
                  ? `Pick the ${partyType}, the account and the amount to see the debits and credits.`
                  : "Balance the debits and credits to see the entries."}
            </Typography.Text>
          ) : preview.isError ? (
            <Alert
              type="error"
              showIcon
              title={preview.error.message}
              description={
                Object.keys(preview.error.fields).length > 0 ? (
                  <ul className="voucher-form-errors">
                    {Object.values(preview.error.fields).map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                ) : undefined
              }
            />
          ) : preview.data ? (
            <div className={previewStale ? "voucher-form-stale" : undefined}>
              <LedgerRows {...preview.data.voucher.ledger} />
            </div>
          ) : (
            <Skeleton active paragraph={{ rows: 3 }} title={false} />
          )}
        </section>
      </div>
    </Form>
  );
};

interface VoucherFormDrawerProps {
  type: VoucherTypeInfo;
  open: boolean;
  onClose: () => void;
}

/**
 * The new-voucher form in a drawer over the type's page. Each opening starts a
 * fresh form; closing with unsaved input asks first, and nothing closes mid-save.
 */
const VoucherFormDrawer: FC<VoucherFormDrawerProps> = ({
  type,
  open,
  onClose,
}) => {
  const confirm = useConfirmDialog();
  const can = usePermission();
  const canPost = can("voucher.post");
  // Half the screen from md up; the whole screen below that.
  const { md } = Grid.useBreakpoint();
  const formRef = useRef<VoucherFormHandle>(null);
  const edited = useRef(false);
  const onEdit = useCallback(() => {
    edited.current = true;
  }, []);
  const [saving, setSaving] = useState<SaveMode | null>(null);
  const name = type.name.toLowerCase();

  const requestClose = () => {
    if (saving) return;
    if (!edited.current) {
      onClose();
      return;
    }
    confirm({
      title: `Discard this ${name}?`,
      content: "What you've entered hasn't been saved and will be lost.",
      icon: <DeleteOutlined />,
      tone: "danger",
      okText: "Discard",
      cancelText: "Keep editing",
      onOk: onClose,
    });
  };

  return (
    <Drawer
      open={open}
      onClose={requestClose}
      afterOpenChange={(visible) => {
        if (!visible) edited.current = false;
      }}
      destroyOnHidden
      size={md ? "50%" : "100%"}
      title={`New ${name}`}
      rootClassName="voucher-drawer"
      // Fixed at the bottom; only the form above it scrolls.
      footer={
        <div className="voucher-form-bar">
          {!canPost && (
            <Typography.Text type="secondary" className="voucher-form-bar-text">
              Drafts only: someone with posting rights posts them.
            </Typography.Text>
          )}
          <div className="voucher-form-bar-actions">
            <Button onClick={requestClose} disabled={saving !== null}>
              Cancel
            </Button>
            <Button
              icon={<SaveOutlined />}
              onClick={() => formRef.current?.save(false)}
              loading={saving === "draft"}
              disabled={saving !== null}
            >
              Save draft
            </Button>
            {canPost && (
              <Button
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => formRef.current?.save(true)}
                loading={saving === "post"}
                disabled={saving !== null}
              >
                Save and post
              </Button>
            )}
          </div>
        </div>
      }
    >
      <VoucherForm
        ref={formRef}
        type={type}
        onEdit={onEdit}
        onSavingChange={setSaving}
      />
    </Drawer>
  );
};

export default VoucherFormDrawer;
