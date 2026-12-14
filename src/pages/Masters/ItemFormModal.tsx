import { AppstoreAddOutlined, EditOutlined } from "@ant-design/icons";
import { AutoComplete, Form, Input, Select } from "antd";
import { useEffect, useMemo, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import {
  amountRules,
  codeRules,
  ITEM_UNITS,
  toUpperCase,
} from "../../config/masters.ts";
import {
  useCreateItemMutation,
  useTaxesQuery,
  useUpdateItemMutation,
} from "../../hooks/api/useMasterApi.ts";
import type { Item, UpdateItemRequest } from "../../interface/master.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";
import { formatAmount, normalizeAmount } from "../../utils/money.ts";

interface ItemFormValues {
  code: string;
  name: string;
  unit: string;
  price: string;
  taxId: string | undefined;
  description: string;
}

const FIELDS = [
  "code",
  "name",
  "unit",
  "price",
  "taxId",
  "description",
] as const;

const EMPTY: ItemFormValues = {
  code: "",
  name: "",
  unit: "pcs",
  price: "",
  taxId: undefined,
  description: "",
};

const UNIT_OPTIONS = ITEM_UNITS.map((unit) => ({ value: unit }));

interface ItemFormModalProps {
  open: boolean;
  item?: Item | null;
  onClose: () => void;
}

/** Create or edit an item: its price and the VAT it carries. */
const ItemFormModal: FC<ItemFormModalProps> = ({ open, item, onClose }) => {
  const [form] = Form.useForm<ItemFormValues>();
  const taxes = useTaxesQuery();
  const create = useCreateItemMutation();
  const update = useUpdateItemMutation();
  const saving = create.isPending || update.isPending;

  // Active taxes only; an item already on an inactive one still shows it.
  const taxOptions = useMemo(
    () =>
      (taxes.data ?? [])
        .filter((tax) => tax.isActive || tax.id === item?.tax?.id)
        .map((tax) => ({
          value: tax.id,
          label: tax.isActive ? tax.name : `${tax.name} (inactive)`,
        })),
    [taxes.data, item],
  );

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      item
        ? {
            code: item.code,
            name: item.name,
            unit: item.unit,
            price: item.price,
            taxId: item.tax?.id,
            description: item.description,
          }
        : EMPTY,
    );
  }, [open, item, form]);

  // A new item starts on the first active tax (VAT 5% for most companies).
  useEffect(() => {
    if (open && !item && !form.getFieldValue("taxId") && taxOptions[0]) {
      form.setFieldValue("taxId", taxOptions[0].value);
    }
  }, [open, item, taxOptions, form]);

  const handleOk = async () => {
    let values: ItemFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    const price = normalizeAmount(values.price);
    const taxId = values.taxId ?? "";
    try {
      if (item) {
        const changes: UpdateItemRequest = {};
        const name = values.name.trim();
        const unit = values.unit.trim();
        const description = values.description.trim();
        if (name !== item.name) changes.name = name;
        if (unit !== item.unit) changes.unit = unit;
        if (description !== item.description) changes.description = description;
        // "99.9" and "99.90" are the same price: compare them formatted, as strings.
        if (formatAmount(price) !== formatAmount(item.price))
          changes.price = price;
        if (taxId !== item.tax?.id) changes.taxId = taxId;
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ id: item.id, input: changes });
        }
      } else {
        await create.mutateAsync({
          code: values.code,
          name: values.name.trim(),
          unit: values.unit.trim(),
          price,
          taxId,
          description: values.description.trim(),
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
      icon={item ? <EditOutlined /> : <AppstoreAddOutlined />}
      title={item ? `Edit ${item.name}` : "New item"}
      description={
        item
          ? "Changes apply to new vouchers; past vouchers keep their price and tax."
          : "The code can't be changed later."
      }
      okText={item ? "Save changes" : "Create item"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
    >
      <Form
        form={form}
        name="item"
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="code"
            label="Code"
            normalize={toUpperCase}
            rules={codeRules(30)}
          >
            <Input placeholder="ITEM-D" maxLength={30} disabled={!!item} />
          </Form.Item>

          <Form.Item
            name="unit"
            label="Unit"
            rules={[
              { required: true, whitespace: true, message: "Enter a unit" },
              { max: 20, message: "At most 20 characters" },
            ]}
          >
            <AutoComplete options={UNIT_OPTIONS} placeholder="pcs" />
          </Form.Item>

          <Form.Item
            name="name"
            label="Item name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 150, message: "At most 150 characters" },
            ]}
          >
            <Input placeholder="A4 copier paper, 500 sheets" />
          </Form.Item>

          <Form.Item
            name="price"
            label="Price"
            tooltip="Before VAT, up to 2 decimals."
            rules={amountRules("Enter a price")}
          >
            <Input placeholder="0.00" inputMode="decimal" />
          </Form.Item>

          <Form.Item
            name="taxId"
            label="VAT"
            rules={[{ required: true, message: "Choose a tax rate" }]}
          >
            <Select
              options={taxOptions}
              loading={taxes.isPending}
              placeholder="Choose a tax rate"
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            className="form-modal-span-full"
            rules={[{ max: 300, message: "At most 300 characters" }]}
          >
            <Input.TextArea rows={2} placeholder="Shown on invoice lines" />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default ItemFormModal;
