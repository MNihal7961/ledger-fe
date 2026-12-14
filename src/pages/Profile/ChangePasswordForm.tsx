import { CheckCircleFilled, CheckCircleOutlined } from "@ant-design/icons";
import { Button, Form, Input, Typography, type FormRule } from "antd";
import type { FC } from "react";
import { useChangePasswordMutation } from "../../hooks/api/useAuthApi.ts";
import type { ChangePasswordRequest } from "../../interface/auth.ts";
import { applyFieldErrors } from "../../utils/formErrors.ts";
import "./ChangePasswordForm.scss";

interface ChangePasswordValues extends ChangePasswordRequest {
  confirmPassword: string;
}

// Same rules as the API's password schema. One list drives both the validation
// and the live checklist, so the two can't disagree.
const PASSWORD_REQUIREMENTS: { label: string; test: (value: string) => boolean }[] = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "A number", test: (value) => /[0-9]/.test(value) },
  { label: "A special character", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

const newPasswordRules: FormRule[] = [
  { required: true, message: "Enter a new password" },
  {
    validator: (_, value?: string) =>
      !value || PASSWORD_REQUIREMENTS.every(({ test }) => test(value))
        ? Promise.resolve()
        : Promise.reject(new Error("Meet every requirement below")),
  },
  {
    // bcrypt only uses the first 72 bytes, so the API rejects longer passwords.
    validator: (_, value?: string) =>
      !value || new TextEncoder().encode(value).length <= 72
        ? Promise.resolve()
        : Promise.reject(new Error("Password is too long")),
  },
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

/** Ticks off each requirement as the user types. */
const PasswordChecklist: FC<{ value: string }> = ({ value }) => (
  <div className="password-checklist" aria-live="polite">
    {PASSWORD_REQUIREMENTS.map(({ label, test }) => {
      const met = test(value);
      return (
        <div
          key={label}
          className={
            met
              ? "password-checklist-item password-checklist-item-met"
              : "password-checklist-item"
          }
        >
          {met ? (
            <CheckCircleFilled className="password-checklist-icon" />
          ) : (
            <CheckCircleOutlined className="password-checklist-icon" />
          )}
          <Typography.Text
            type={met ? undefined : "secondary"}
            className="password-checklist-label"
          >
            {label}
          </Typography.Text>
        </div>
      );
    })}
  </div>
);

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
