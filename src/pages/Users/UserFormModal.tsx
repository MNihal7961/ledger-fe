import { EditOutlined, UserAddOutlined } from "@ant-design/icons";
import { Form, Input, Select } from "antd";
import { useEffect, type FC } from "react";
import PasswordChecklist from "../../components/auth/PasswordChecklist.tsx";
import FormModal from "../../components/common/FormModal.tsx";
import { USER_STATUS_OPTIONS } from "../../config/userStatus.ts";
import {
  useCreateUserMutation,
  useUpdateUserMutation,
} from "../../hooks/api/useUserApi.ts";
import type {
  ManagedUser,
  UpdateUserRequest,
  UserStatus,
} from "../../interface/user.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";
import { passwordRules } from "../../utils/password.ts";

interface UserFormValues {
  name: string;
  email: string;
  password: string;
  phone: string;
  status: UserStatus;
}

const FIELDS = ["name", "email", "password", "phone", "status"] as const;

const EMPTY: UserFormValues = {
  name: "",
  email: "",
  password: "",
  phone: "",
  status: "active",
};

interface UserFormModalProps {
  open: boolean;
  /** The user to edit; leave out to create one. */
  user?: ManagedUser | null;
  /** The logged-in user's id: nobody can change their own status. */
  currentUserId?: string;
  onClose: () => void;
}

/** Create a user (they get roles afterwards), or edit one's name, phone and status. */
const UserFormModal: FC<UserFormModalProps> = ({
  open,
  user,
  currentUserId,
  onClose,
}) => {
  const [form] = Form.useForm<UserFormValues>();
  const password = Form.useWatch("password", form) ?? "";
  const create = useCreateUserMutation();
  const update = useUpdateUserMutation();
  const saving = create.isPending || update.isPending;
  const isSelf = !!user && user.id === currentUserId;

  // Fresh values every time it opens: blank for a new user, the current ones to edit.
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(
      user
        ? {
            ...EMPTY,
            name: user.name,
            email: user.email,
            phone: user.phone ?? "",
            status: user.status,
          }
        : EMPTY,
    );
  }, [open, user, form]);

  const handleOk = async () => {
    let values: UserFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return; // antd shows the errors under the fields
    }

    const phone = values.phone.trim() || null;
    try {
      if (user) {
        // Send only what changed; the API rejects an empty update.
        const changes: UpdateUserRequest = {};
        if (values.name.trim() !== user.name) changes.name = values.name.trim();
        if (phone !== user.phone) changes.phone = phone;
        if (!isSelf && values.status !== user.status)
          changes.status = values.status;
        if (Object.keys(changes).length > 0) {
          await update.mutateAsync({ userId: user.id, input: changes });
        }
      } else {
        await create.mutateAsync({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
          phone,
          status: values.status,
        });
      }
      onClose();
    } catch (err) {
      // e.g. 409 USER_EMAIL_TAKEN comes with { email: "Already in use" }
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  return (
    <FormModal
      open={open}
      icon={user ? <EditOutlined /> : <UserAddOutlined />}
      title={user ? `Edit ${user.name}` : "New user"}
      description={
        user
          ? "The email address is their login and can't be changed."
          : "They can log in once you give them a role."
      }
      okText={user ? "Save changes" : "Create user"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
    >
      <Form
        form={form}
        name="user" // prefixes input ids (user_name), unique across mounted modals
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="name"
            label="Full name"
            className="form-modal-span-full"
            rules={[
              { required: true, whitespace: true, message: "Enter a name" },
              { min: 2, message: "At least 2 characters" },
              { max: 100, message: "At most 100 characters" },
            ]}
          >
            <Input placeholder="Sara Ahmed" autoComplete="off" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            className="form-modal-span-full"
            rules={[
              { required: true, message: "Enter an email address" },
              { type: "email", message: "Enter a valid email address" },
            ]}
          >
            <Input
              placeholder="sara@company.com"
              autoComplete="off"
              disabled={!!user}
            />
          </Form.Item>

          {!user && (
            <Form.Item
              name="password"
              label="Temporary password"
              className="form-modal-span-full"
              tooltip="Share it with them privately. They can change it from their profile."
              rules={passwordRules("Enter a password")}
              extra={<PasswordChecklist value={password} />}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          )}

          <Form.Item
            name="phone"
            label="Phone"
            rules={[{ max: 20, message: "At most 20 characters" }]}
          >
            <Input placeholder="+971 50 000 0000" autoComplete="off" />
          </Form.Item>

          <Form.Item
            name="status"
            label="Status"
            extra={isSelf ? "You can't change your own status." : undefined}
            rules={[{ required: true, message: "Choose a status" }]}
          >
            <Select options={USER_STATUS_OPTIONS} disabled={isSelf} />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default UserFormModal;
