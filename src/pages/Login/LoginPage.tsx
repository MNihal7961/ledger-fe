import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { Button, Form, Input, Typography } from "antd";
import type { FC } from "react";
import { DEMO_LOGINS } from "../../config/demoLogins.ts";
import { useLoginMutation } from "../../hooks/api/useAuthApi.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import type { LoginRequest } from "../../interface/auth.ts";
import { applyFieldErrors } from "../../utils/formErrors.ts";
import "./LoginPage.scss";

const LoginPage: FC = () => {
  const [form] = Form.useForm<LoginRequest>();
  const login = useLoginMutation();
  useDocumentTitle("Log in");

  const handleFinish = (values: LoginRequest) => {
    if (login.isPending) return;
    login.mutate(values, {
      onError: (error) =>
        applyFieldErrors(form, error.fields, ["email", "password"]),
    });
  };

  return (
    <div className="auth-form">
      <div className="auth-form-header">
        <Typography.Title level={2} className="auth-form-title">
          Welcome back
        </Typography.Title>
        <Typography.Paragraph type="secondary" className="auth-form-subtitle">
          Log in to your Ledger workspace.
        </Typography.Paragraph>
      </div>

      <Form<LoginRequest>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={handleFinish}
      >
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Enter your email" },
            { type: "email", message: "Enter a valid email address" },
          ]}
        >
          <Input
            size="large"
            prefix={<MailOutlined />}
            placeholder="you@company.com"
            autoComplete="username"
          />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: "Enter your password" }]}
        >
          <Input.Password
            size="large"
            prefix={<LockOutlined />}
            placeholder="Password"
            autoComplete="current-password"
          />
        </Form.Item>

        <Form.Item className="auth-form-submit">
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={login.isPending}
          >
            Log in
          </Button>
        </Form.Item>
      </Form>

      <div className="demo-logins">
        <Typography.Text strong className="demo-logins-title">
          Demo logins
        </Typography.Text>
        {DEMO_LOGINS.map((user) => (
          <div key={user.email} className="demo-login">
            <div className="demo-login-head">
              <Typography.Text strong>{user.role}</Typography.Text>
              <Typography.Text type="secondary" className="demo-login-note">
                {user.note}
              </Typography.Text>
            </div>
            <div className="demo-login-row">
              <Typography.Text type="secondary" className="demo-login-label">
                Email
              </Typography.Text>
              <Typography.Text copyable>{user.email}</Typography.Text>
            </div>
            <div className="demo-login-row">
              <Typography.Text type="secondary" className="demo-login-label">
                Password
              </Typography.Text>
              <Typography.Text type="danger" strong copyable>
                {user.password}
              </Typography.Text>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LoginPage;
