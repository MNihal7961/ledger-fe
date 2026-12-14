import {
  Button,
  Card,
  Form,
  Input,
  Space,
  Typography,
  type FormRule,
} from "antd";
import type { FC } from "react";
import { useNavigate } from "react-router";
import { useChangePasswordMutation } from "../../hooks/api/useAuthApi.ts";
import type { ChangePasswordRequest } from "../../interface/auth.ts";
import { PATHS } from "../../routes/paths.ts";
import { applyFieldErrors } from "../../utils/formErrors.ts";
import "./ChangePasswordPage.scss";

interface ChangePasswordValues extends ChangePasswordRequest {
  confirmPassword: string;
}

const newPasswordRules: FormRule[] = [
  { required: true, message: "Enter a new password" },
  { min: 8, message: "Use at least 8 characters" },
  { pattern: /[a-z]/, message: "Add a lowercase letter" },
  { pattern: /[A-Z]/, message: "Add an uppercase letter" },
  { pattern: /[0-9]/, message: "Add a number" },
  { pattern: /[^A-Za-z0-9]/, message: "Add a special character" },
  {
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

const ChangePasswordPage: FC = () => {
  const [form] = Form.useForm<ChangePasswordValues>();
  const changePassword = useChangePasswordMutation();
  const navigate = useNavigate();
  const submitting = changePassword.isPending;

  const handleFinish = ({
    currentPassword,
    newPassword,
  }: ChangePasswordValues) => {
    if (submitting) return;
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onError: (error) =>
          applyFieldErrors(form, error.fields, [
            "currentPassword",
            "newPassword",
          ]),
      },
    );
  };

  return (
    <Card title="Change password" className="change-password">
      <Typography.Paragraph type="secondary" className="change-password-hint">
        You will be logged out on every device and asked to log in again with
        the new password.
      </Typography.Paragraph>

      <Form<ChangePasswordValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={handleFinish}
      >
        <Form.Item
          label="Current password"
          name="currentPassword"
          rules={[{ required: true, message: "Enter your current password" }]}
        >
          <Input.Password autoComplete="current-password" autoFocus />
        </Form.Item>

        <Form.Item
          label="New password"
          name="newPassword"
          dependencies={["currentPassword"]}
          rules={newPasswordRules}
          extra="At least 8 characters, with upper and lowercase letters, a number and a special character."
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

        <Form.Item className="change-password-actions">
          <Space>
            <Button type="primary" htmlType="submit" loading={submitting}>
              Change password
            </Button>
            <Button onClick={() => navigate(PATHS.home)} disabled={submitting}>
              Cancel
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default ChangePasswordPage;
