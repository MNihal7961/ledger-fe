import { Button, Form, Input, type FormRule } from "antd";
import type { FC } from "react";
import PasswordChecklist from "../../components/auth/PasswordChecklist.tsx";
import { useChangePasswordMutation } from "../../hooks/api/useAuthApi.ts";
import type { ChangePasswordRequest } from "../../interface/auth.ts";
import { applyFieldErrors } from "../../utils/formErrors.ts";
import { passwordRules } from "../../utils/password.ts";
import "./ChangePasswordForm.scss";

interface ChangePasswordValues extends ChangePasswordRequest {
  confirmPassword: string;
}

const newPasswordRules: FormRule[] = [
  ...passwordRules("Enter a new password"),
  ({ getFieldValue }) => ({
    validator: (_, value?: string) =>
      !value || value !== getFieldValue("currentPassword")
        ? Promise.resolve()
        : Promise.reject(
            new Error(
              "New password must be different from the current password",
            ),
          ),
  }),
];

const confirmPasswordRules: FormRule[] = [
  { required: true, message: "Confirm the new password" },
  ({ getFieldValue }) => ({
    validator: (_, value?: string) =>
      !value || value === getFieldValue("newPassword")
        ? Promise.resolve()
        : Promise.reject(new Error("Passwords do not match")),
  }),
];

/** On success every session ends and the user is sent to the login page. */
const ChangePasswordForm: FC = () => {
  const [form] = Form.useForm<ChangePasswordValues>();
  const newPassword = Form.useWatch("newPassword", form) ?? "";
  const changePassword = useChangePasswordMutation();
  const submitting = changePassword.isPending;

  const handleFinish = ({
    currentPassword,
    newPassword,
  }: ChangePasswordValues) => {
    if (submitting) return;
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        // apiClient already toasted the message; also show field errors under the fields.
        onError: (error) =>
          applyFieldErrors(form, error.fields, [
            "currentPassword",
            "newPassword",
          ]),
      },
    );
  };

  return (
    <Form<ChangePasswordValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={handleFinish}
      className="change-password-form"
    >
      <Form.Item
        label="Current password"
        name="currentPassword"
        rules={[{ required: true, message: "Enter your current password" }]}
      >
        <Input.Password autoComplete="current-password" />
      </Form.Item>

      <Form.Item
        label="New password"
        name="newPassword"
        dependencies={["currentPassword"]}
        rules={newPasswordRules}
        extra={<PasswordChecklist value={newPassword} />}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>

      <Form.Item
        label="Confirm new password"
        name="confirmPassword"
        dependencies={["newPassword"]}
        rules={confirmPasswordRules}
      >
        <Input.Password autoComplete="new-password" />
      </Form.Item>

      <div className="change-password-actions">
        <Button
          onClick={() => form.resetFields()}
          disabled={submitting}
        >
          Clear
        </Button>
        <Button type="primary" htmlType="submit" loading={submitting}>
          Update password
        </Button>
      </div>
    </Form>
  );
};

export default ChangePasswordForm;
