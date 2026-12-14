import { ApartmentOutlined, EditOutlined } from "@ant-design/icons";
import { Form, Input, Select, Switch, Typography } from "antd";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import {
  ACCOUNT_GROUPS,
  codeRules,
  toUpperCase,
} from "../../config/masters.ts";
import {
  useCreateAccountMutation,
  useUpdateAccountMutation,
} from "../../hooks/api/useMasterApi.ts";
import type {
  Account,
  AccountGroup,
  UpdateAccountRequest,
} from "../../interface/master.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";

interface AccountFormValues {
  code: string;
  name: string;
  group: AccountGroup;
  isCashBank: boolean;
  description: string;
}

const FIELDS = ["code", "name", "group", "isCashBank", "description"] as const;

const EMPTY: AccountFormValues = {
  code: "",
  name: "",
  group: "asset",
  isCashBank: false,
  description: "",
};

const GROUP_OPTIONS = ACCOUNT_GROUPS.map(({ value, label }) => ({
  value,
  label,
}));

interface AccountFormModalProps {
  open: boolean;
  /** The account to edit; leave out to create one. */
  account?: Account | null;
  onClose: () => void;
}

/**
 * Create an account, or edit one. A system account (Cash, Sales, VAT Output, …)
 * can be renamed, but its group and cash/bank flag are locked: posting relies on them.
 */
const AccountFormModal: FC<AccountFormModalProps> = ({
  open,
  account,
  onClose,
}) => {
  const [form] = Form.useForm<AccountFormValues>();
  const group = Form.useWatch("group", form);
  const create = useCreateAccountMutation();
  const update = useUpdateAccountMutation();
  const saving = create.isPending || update.isPending;
  const isSystem = Boolean(account?.isSystem);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(account ? { ...EMPTY, ...account } : EMPTY);
  }, [open, account, form]);

  // Only asset accounts can be cash or bank: turn the flag off when the group changes.
  useEffect(() => {
    if (group && group !== "asset") form.setFieldValue("isCashBank", false);
  }, [group, form]);

  const handleOk = async () => {
    let values: AccountFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    try {
      if (account) {
        const changes: UpdateAccountRequest = {};
        const name = values.name.trim();
        const description = values.description.trim();
        if (name !== account.name) changes.name = name;
        if (description !== account.description)
          changes.description = description;
        if (!isSystem) {
          if (values.group !== account.group) changes.group = values.group;
          if (values.isCashBank !== account.isCashBank) {
            changes.isCashBank = values.isCashBank;
          }
        }
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ id: account.id, input: changes });
        }
      } else {
        await create.mutateAsync({
          ...values,
          name: values.name.trim(),
          description: values.description.trim(),
        });
      }
      onClose();
    } catch (err) {
      // e.g. 409 ACCOUNT_CODE_TAKEN → { code: "Already in use" }
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  return (
    <FormModal
      open={open}
      icon={account ? <EditOutlined /> : <ApartmentOutlined />}
      title={account ? `Edit ${account.name}` : "New account"}
      description={
        isSystem
          ? "A system account: you can rename it, but posting relies on its group and type."
          : account
            ? "The code can't be changed."
            : "The code can't be changed later, so pick it with care."
      }
      okText={account ? "Save changes" : "Create account"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
    >
      <Form
        form={form}
        name="account"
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
            <Input placeholder="1020" maxLength={20} disabled={!!account} />
          </Form.Item>

          <Form.Item
            name="group"
            label="Group"
            rules={[{ required: true, message: "Choose a group" }]}
          >
            <Select options={GROUP_OPTIONS} disabled={isSystem} />
          </Form.Item>

          <Form.Item
            name="name"
            label="Account name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 100, message: "At most 100 characters" },
            ]}
          >
            <Input placeholder="Emirates NBD current account" />
          </Form.Item>

          <Form.Item
            label="Cash or bank account"
            className="form-modal-span-full"
            extra="Receipts and payments can be made from it. Asset accounts only."
          >
            <div className="master-form-switch">
              <Form.Item name="isCashBank" valuePropName="checked" noStyle>
                <Switch disabled={isSystem || group !== "asset"} />
              </Form.Item>
              <Typography.Text type="secondary">
                {group === "asset"
                  ? "Money comes in and goes out of it"
                  : "Not an asset account"}
              </Typography.Text>
            </div>
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            className="form-modal-span-full"
            rules={[{ max: 300, message: "At most 300 characters" }]}
          >
            <Input.TextArea rows={2} placeholder="What this account is for" />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default AccountFormModal;
