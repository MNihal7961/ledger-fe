import { EditOutlined, PercentageOutlined } from "@ant-design/icons";
import { Form, Input } from "antd";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { codeRules, percentRules, toUpperCase } from "../../config/masters.ts";
import {
  useCreateTaxMutation,
  useUpdateTaxMutation,
} from "../../hooks/api/useMasterApi.ts";
import type { Tax } from "../../interface/master.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";

interface TaxFormValues {
  code: string;
  name: string;
  rate: string;
}

const FIELDS = ["code", "name", "rate"] as const;
const EMPTY: TaxFormValues = { code: "", name: "", rate: "" };

interface TaxFormModalProps {
  open: boolean;
  tax?: Tax | null;
  onClose: () => void;
}

/** Create a tax rate, or rename one. The rate itself never changes after creation. */
const TaxFormModal: FC<TaxFormModalProps> = ({ open, tax, onClose }) => {
  const [form] = Form.useForm<TaxFormValues>();
  const create = useCreateTaxMutation();
  const update = useUpdateTaxMutation();
  const saving = create.isPending || update.isPending;

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      tax ? { code: tax.code, name: tax.name, rate: String(tax.rate) } : EMPTY,
    );
  }, [open, tax, form]);

  const handleOk = async () => {
    let values: TaxFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    try {
      const name = values.name.trim();
      if (tax) {
        if (name !== tax.name)
          await update.mutateAsync({ id: tax.id, input: { name } });
      } else {
        await create.mutateAsync({
          code: values.code,
          name,
          rate: values.rate.trim(),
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
      icon={tax ? <EditOutlined /> : <PercentageOutlined />}
      title={tax ? `Edit ${tax.name}` : "New tax rate"}
      description={
        tax
          ? "The rate can't change: vouchers keep the rate they used. For a new rate, add a new tax."
          : "Code and rate can't be changed later."
      }
      okText={tax ? "Save changes" : "Create tax"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={480}
    >
      <Form
        form={form}
        name="tax"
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
            <Input placeholder="VAT5" maxLength={20} disabled={!!tax} />
          </Form.Item>

          <Form.Item name="rate" label="Rate" rules={percentRules}>
            <Input
              placeholder="5"
              suffix="%"
              inputMode="decimal"
              disabled={!!tax}
            />
          </Form.Item>

          <Form.Item
            name="name"
            label="Name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 100, message: "At most 100 characters" },
            ]}
          >
            <Input placeholder="VAT 5%" />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default TaxFormModal;
