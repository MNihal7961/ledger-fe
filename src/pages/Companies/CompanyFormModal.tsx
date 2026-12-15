import { BankOutlined, EditOutlined } from "@ant-design/icons";
import { Form, Input, Select, Switch, Typography } from "antd";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { CURRENCIES, currencyLabel } from "../../config/currencies.ts";
import {
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
} from "../../hooks/api/useCompanyApi.ts";
import type { Company, UpdateCompanyRequest } from "../../interface/company.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";
import "./CompanyFormModal.scss";

interface CompanyFormValues {
  name: string;
  code: string;
  baseCurrency: string;
  trn: string;
  email: string;
  phone: string;
  address: string;
  makerChecker: boolean;
}

const FIELDS = [
  "name",
  "code",
  "baseCurrency",
  "trn",
  "email",
  "phone",
  "address",
  "makerChecker",
] as const;

// Fields that can be edited after creation (code and currency can't).
const EDITABLE = ["name", "trn", "email", "phone", "address"] as const;

const EMPTY: CompanyFormValues = {
  name: "",
  code: "",
  baseCurrency: "AED",
  trn: "",
  email: "",
  phone: "",
  address: "",
  makerChecker: false,
};

const toUpperCase = (value?: string) => value?.toUpperCase();

const CURRENCY_OPTIONS = CURRENCIES.map((currency) => ({
  value: currency.code,
  label: currencyLabel(currency.code),
}));

interface CompanyFormModalProps {
  open: boolean;
  /** The company to edit; leave out to create one. */
  company?: Company | null;
  onClose: () => void;
}

/** Create a company, or edit one's name, TRN and contact details. */
const CompanyFormModal: FC<CompanyFormModalProps> = ({
  open,
  company,
  onClose,
}) => {
  const [form] = Form.useForm<CompanyFormValues>();
  const create = useCreateCompanyMutation();
  const update = useUpdateCompanyMutation();
  const saving = create.isPending || update.isPending;

  // Fresh values every time it opens: blank for a new company, the current ones to edit.
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(company ? { ...EMPTY, ...company } : EMPTY);
  }, [open, company, form]);

  const handleOk = async () => {
    let values: CompanyFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return; // antd shows the errors under the fields
    }

    try {
      if (company) {
        // Send only what changed; the API rejects an empty update.
        const changes: UpdateCompanyRequest = {};
        for (const key of EDITABLE) {
          const value = values[key].trim();
          if (value !== company[key]) changes[key] = value;
        }
        if (values.makerChecker !== company.makerChecker) {
          changes.makerChecker = values.makerChecker;
        }
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ companyId: company.id, input: changes });
        }
      } else {
        await create.mutateAsync(values);
      }
      onClose();
    } catch (err) {
      // e.g. 409 COMPANY_CODE_TAKEN comes with { code: "Already in use" }
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  return (
    <FormModal
      open={open}
      icon={company ? <EditOutlined /> : <BankOutlined />}
      title={company ? `Edit ${company.name}` : "New company"}
      description={
        company
          ? "Code and base currency can't be changed."
          : "Code and base currency can't be changed later, so check them."
      }
      okText={company ? "Save changes" : "Create company"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
    >
      <Form
        form={form}
        name="company" // prefixes input ids (company_name), unique even with both modals mounted
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="name"
            label="Company name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 100, message: "At most 100 characters" },
            ]}
          >
            <Input placeholder="Demo Trading LLC" autoComplete="organization" />
          </Form.Item>

          <Form.Item
            name="code"
            label="Code"
            normalize={toUpperCase}
            tooltip="A short, unique code for the company."
            rules={[
              { required: true, message: "Enter a code" },
              {
                pattern: /^[A-Z0-9]{2,10}$/,
                message: "2–10 letters or digits",
              },
            ]}
          >
            <Input placeholder="DEMO" maxLength={10} disabled={!!company} />
          </Form.Item>

          <Form.Item
            name="baseCurrency"
            label="Base currency"
            tooltip="Every branch of the company keeps its books in this currency."
            rules={[{ required: true, message: "Choose a currency" }]}
          >
            <Select
              disabled={!!company}
              placeholder="Choose a currency"
              showSearch={{ optionFilterProp: "label" }}
              // An existing company's currency may not be in the list; still show it.
              options={
                company &&
                !CURRENCIES.some((item) => item.code === company.baseCurrency)
                  ? [
                      ...CURRENCY_OPTIONS,
                      {
                        value: company.baseCurrency,
                        label: company.baseCurrency,
                      },
                    ]
                  : CURRENCY_OPTIONS
              }
            />
          </Form.Item>

          <Form.Item
            name="trn"
            label="Tax registration number (TRN)"
            rules={[{ max: 30, message: "At most 30 characters" }]}
          >
            <Input placeholder="100000000000003" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone"
            rules={[{ max: 30, message: "At most 30 characters" }]}
          >
            <Input placeholder="+971 4 000 0000" autoComplete="tel" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            className="form-modal-span-full"
            rules={[{ type: "email", message: "Enter a valid email address" }]}
          >
            <Input placeholder="accounts@company.com" autoComplete="email" />
          </Form.Item>

          <Form.Item
            name="address"
            label="Address"
            className="form-modal-span-full"
            rules={[{ max: 300, message: "At most 300 characters" }]}
          >
            <Input.TextArea
              rows={2}
              placeholder="Office, street, city"
              autoComplete="street-address"
            />
          </Form.Item>

          <div className="form-modal-span-full company-form-switch">
            <Form.Item name="makerChecker" valuePropName="checked" noStyle>
              <Switch id="company_makerChecker" />
            </Form.Item>
            <label
              htmlFor="company_makerChecker"
              className="company-form-switch-text"
            >
              <Typography.Text strong>Maker–checker approval</Typography.Text>
              <Typography.Text type="secondary">
                Vouchers are saved as drafts, and someone other than the person
                who created or last edited a draft posts it.
              </Typography.Text>
            </label>
          </div>
        </div>
      </Form>
    </FormModal>
  );
};

export default CompanyFormModal;
