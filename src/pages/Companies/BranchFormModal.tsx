import { EditOutlined, ShopOutlined } from "@ant-design/icons";
import { Form, Input, Select } from "antd";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { currencyLabel } from "../../config/currencies.ts";
import {
  useCreateBranchMutation,
  useUpdateBranchMutation,
} from "../../hooks/api/useCompanyApi.ts";
import type { Branch, UpdateBranchRequest } from "../../interface/company.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";

interface BranchFormValues {
  name: string;
  code: string;
  phone: string;
  address: string;
}

const FIELDS = ["name", "code", "phone", "address"] as const;

// Fields that can be edited after creation (the code is in voucher numbers).
const EDITABLE = ["name", "phone", "address"] as const;

const EMPTY: BranchFormValues = { name: "", code: "", phone: "", address: "" };

const toUpperCase = (value?: string) => value?.toUpperCase();

interface BranchFormModalProps {
  open: boolean;
  companyId: string;
  companyName: string;
  /** The company's base currency: every branch keeps its books in it. */
  companyCurrency: string;
  /** The branch to edit; leave out to create one. */
  branch?: Branch | null;
  onClose: () => void;
}

/** Add a branch to a company, or edit one's name and contact details. */
const BranchFormModal: FC<BranchFormModalProps> = ({
  open,
  companyId,
  companyName,
  companyCurrency,
  branch,
  onClose,
}) => {
  const [form] = Form.useForm<BranchFormValues>();
  const create = useCreateBranchMutation(companyId);
  const update = useUpdateBranchMutation();
  const saving = create.isPending || update.isPending;

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(branch ? { ...EMPTY, ...branch } : EMPTY);
  }, [open, branch, form]);

  const handleOk = async () => {
    let values: BranchFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    try {
      if (branch) {
        const changes: UpdateBranchRequest = {};
        for (const key of EDITABLE) {
          const value = values[key].trim();
          if (value !== branch[key]) changes[key] = value;
        }
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ branchId: branch.id, input: changes });
        }
      } else {
        await create.mutateAsync(values);
      }
      onClose();
    } catch (err) {
      // e.g. 409 BRANCH_CODE_TAKEN comes with { code: "Already in use" }
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  return (
    <FormModal
      open={open}
      icon={branch ? <EditOutlined /> : <ShopOutlined />}
      title={branch ? `Edit ${branch.name}` : "New branch"}
      description={
        branch
          ? "The code is part of voucher numbers, so it can't be changed."
          : `Adds a branch to ${companyName}. Its code goes into voucher numbers and can't be changed later.`
      }
      okText={branch ? "Save changes" : "Create branch"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={520}
    >
      <Form
        form={form}
        name="branch" // prefixes input ids (branch_name), unique even with both modals mounted
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="name"
            label="Branch name"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 100, message: "At most 100 characters" },
            ]}
          >
            <Input placeholder="Dubai" />
          </Form.Item>

          <Form.Item
            name="code"
            label="Code"
            normalize={toUpperCase}
            tooltip="Used in voucher numbers, e.g. DXB-SI-2026-00001."
            rules={[
              { required: true, message: "Enter a code" },
              { pattern: /^[A-Z0-9]{2,5}$/, message: "2–5 letters or digits" },
            ]}
          >
            <Input placeholder="DXB" maxLength={5} disabled={!!branch} />
          </Form.Item>

          {/* Not a branch field: shown so the currency is clear while setting one up.
              The API keeps one base currency per company. */}
          <Form.Item
            label="Currency"
            extra="Comes from the company. All its branches use the same base currency."
          >
            <Select
              disabled
              value={companyCurrency}
              options={[
                {
                  value: companyCurrency,
                  label: currencyLabel(companyCurrency),
                },
              ]}
            />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone"
            rules={[{ max: 30, message: "At most 30 characters" }]}
          >
            <Input placeholder="+971 4 000 0000" autoComplete="tel" />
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
        </div>
      </Form>
    </FormModal>
  );
};

export default BranchFormModal;
