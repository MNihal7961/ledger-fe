import { EditOutlined, ShopOutlined, UserAddOutlined } from "@ant-design/icons";
import { Form, Input, Select } from "antd";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { CURRENCIES, currencyLabel } from "../../config/currencies.ts";
import { amountRules, codeRules, toUpperCase } from "../../config/masters.ts";
import {
  useCreatePartyMutation,
  useUpdatePartyMutation,
} from "../../hooks/api/useMasterApi.ts";
import { useCompanySettings } from "../../hooks/useCompanySettings.ts";
import type {
  Party,
  PartyType,
  UpdatePartyRequest,
} from "../../interface/master.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";
import { formatAmount, normalizeAmount } from "../../utils/money.ts";

interface PartyFormValues {
  code: string;
  name: string;
  email: string;
  phone: string;
  trn: string;
  address: string;
  currency: string;
  creditLimit: string;
}

const FIELDS = [
  "code",
  "name",
  "email",
  "phone",
  "trn",
  "address",
  "currency",
  "creditLimit",
] as const;
const TEXT_FIELDS = ["name", "email", "phone", "trn", "address"] as const;

const EMPTY: PartyFormValues = {
  code: "",
  name: "",
  email: "",
  phone: "",
  trn: "",
  address: "",
  currency: "",
  creditLimit: "",
};

/** "" → null (no limit); "50,000" → "50000". */
const toCreditLimit = (value: string): string | null =>
  value.trim() ? normalizeAmount(value) : null;

interface PartyFormModalProps {
  open: boolean;
  type: PartyType;
  party?: Party | null;
  onClose: () => void;
}

/** Create or edit a customer or supplier: contact details and credit limit. */
const PartyFormModal: FC<PartyFormModalProps> = ({
  open,
  type,
  party,
  onClose,
}) => {
  const [form] = Form.useForm<PartyFormValues>();
  const create = useCreatePartyMutation();
  const update = useUpdatePartyMutation();
  const saving = create.isPending || update.isPending;
  const noun = type === "customer" ? "customer" : "supplier";
  const { baseCurrency } = useCompanySettings();
  const currencyOptions = [
    ...CURRENCIES.map((currency) => currency.code),
    ...[baseCurrency, party?.currency ?? ""].filter(
      (code) => code && !CURRENCIES.some((currency) => currency.code === code),
    ),
  ].map((code) => ({
    value: code,
    label:
      code === baseCurrency
        ? `${currencyLabel(code)} (base)`
        : currencyLabel(code),
  }));

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      party
        ? { ...EMPTY, ...party, creditLimit: party.creditLimit ?? "" }
        : { ...EMPTY, currency: baseCurrency },
    );
  }, [open, party, form, baseCurrency]);

  const handleOk = async () => {
    let values: PartyFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    const creditLimit = toCreditLimit(values.creditLimit);
    try {
      if (party) {
        const changes: UpdatePartyRequest = {};
        for (const key of TEXT_FIELDS) {
          const value = values[key].trim();
          if (value !== party[key]) changes[key] = value;
        }
        // "50000" and "50000.00" are the same limit: compare them formatted, as strings.
        const asText = (value: string | null) =>
          value === null ? null : formatAmount(value);
        if (asText(creditLimit) !== asText(party.creditLimit)) {
          changes.creditLimit = creditLimit;
        }
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ id: party.id, input: changes });
        }
      } else {
        await create.mutateAsync({
          type,
          code: values.code,
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          trn: values.trn.trim(),
          address: values.address.trim(),
          // The base currency is the server's default: send only another one.
          ...(values.currency !== baseCurrency && {
            currency: values.currency,
          }),
          creditLimit,
        });
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  return (
    <FormModal
      open={open}
      icon={
        party ? (
          <EditOutlined />
        ) : type === "customer" ? (
          <UserAddOutlined />
        ) : (
          <ShopOutlined />
        )
      }
      title={party ? `Edit ${party.name}` : `New ${noun}`}
      description={
        party
          ? "The code and currency can't be changed."
          : "The code and currency can't be changed later."
      }
      okText={party ? "Save changes" : `Create ${noun}`}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
    >
      <Form
        form={form}
        name="party"
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="code"
            label="Code"
            normalize={toUpperCase}
            rules={codeRules(20)}
          >
            <Input
              placeholder={type === "customer" ? "C010" : "S010"}
              maxLength={20}
              disabled={!!party}
            />
          </Form.Item>

          <Form.Item
            name="currency"
            label="Currency"
            tooltip={`Their invoices and payments are entered in it, with an exchange rate to ${baseCurrency}. The books stay in ${baseCurrency}.`}
            rules={[{ required: true, message: "Choose a currency" }]}
          >
            <Select
              disabled={!!party}
              showSearch={{ optionFilterProp: "label" }}
              options={currencyOptions}
            />
          </Form.Item>

          <Form.Item
            name="creditLimit"
            label={`Credit limit (${baseCurrency})`}
            tooltip={
              type === "customer"
                ? `The most they can owe, in ${baseCurrency}. Leave empty for no limit.`
                : "Leave empty for no limit."
            }
            rules={amountRules()}
          >
            <Input placeholder="No limit" inputMode="decimal" />
          </Form.Item>

          <Form.Item
            name="name"
            label="Name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 150, message: "At most 150 characters" },
            ]}
          >
            <Input
              placeholder={
                type === "customer" ? "Al Noor Trading" : "Desert Wholesale"
              }
            />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            rules={[{ type: "email", message: "Enter a valid email address" }]}
          >
            <Input placeholder="accounts@company.com" autoComplete="off" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone"
            rules={[{ max: 30, message: "At most 30 characters" }]}
          >
            <Input placeholder="+971 4 000 0000" autoComplete="off" />
          </Form.Item>

          <Form.Item
            name="trn"
            label="Tax registration number (TRN)"
            className="form-modal-span-full"
            rules={[{ max: 30, message: "At most 30 characters" }]}
          >
            <Input placeholder="100000000000003" />
          </Form.Item>

          <Form.Item
            name="address"
            label="Address"
            className="form-modal-span-full"
            rules={[{ max: 300, message: "At most 300 characters" }]}
          >
            <Input.TextArea rows={2} placeholder="Office, street, city" />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default PartyFormModal;
