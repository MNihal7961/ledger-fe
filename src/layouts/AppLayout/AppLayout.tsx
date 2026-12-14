import {
  DownOutlined,
  KeyOutlined,
  LogoutOutlined,
  StopOutlined,
} from "@ant-design/icons";
import {
  App,
  Avatar,
  Button,
  Dropdown,
  Layout,
  Typography,
  type MenuProps,
} from "antd";
import type { FC } from "react";
import { Link, Outlet, useNavigate } from "react-router";
import AppLogo from "../../components/common/AppLogo.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import {
  useLogoutAllMutation,
  useLogoutMutation,
} from "../../hooks/api/useAuthApi.ts";
import { PATHS } from "../../routes/paths.ts";
import "./AppLayout.scss";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const AppLayout: FC = () => {
  const { user } = useAuth();
  const logout = useLogoutMutation();
  const logoutAll = useLogoutAllMutation();
  const navigate = useNavigate();
  const { modal } = App.useApp();

  const confirmLogoutAll = () => {
    modal.confirm({
      title: "Log out of all devices?",
      content: "You will be logged out everywhere, including this browser.",
      okText: "Log out everywhere",
      okButtonProps: { danger: true },
      onOk: () => logoutAll.mutateAsync().catch(() => undefined),
    });
  };

  const menuItems: MenuProps["items"] = [
    { key: "change-password", icon: <KeyOutlined />, label: "Change password" },
    { type: "divider" },
    { key: "logout", icon: <LogoutOutlined />, label: "Log out" },
    {
      key: "logout-all",
      icon: <StopOutlined />,
      label: "Log out of all devices",
      danger: true,
    },
  ];

  const handleMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "change-password") navigate(PATHS.changePassword);
    else if (key === "logout") logout.mutate();
    else if (key === "logout-all") confirmLogoutAll();
  };

  return (
    <Layout className="app-layout">
      <Layout.Header className="app-layout-header">
        <Link to={PATHS.home} className="app-layout-brand">
          <AppLogo size={32} />
        </Link>

        <Dropdown
          menu={{ items: menuItems, onClick: handleMenuClick }}
          trigger={["click"]}
          placement="bottomRight"
        >
          <Button
            type="text"
            className="app-layout-user"
            aria-label="Account menu"
          >
            <Avatar
              size="small"
              style={{ backgroundColor: "var(--color-primary)" }}
            >
              {user ? initials(user.name) : null}
            </Avatar>
            <Typography.Text strong className="app-layout-user-name">
              {user?.name}
            </Typography.Text>
            <DownOutlined />
          </Button>
        </Dropdown>
      </Layout.Header>

      <Layout.Content className="app-layout-content">
        <Outlet />
      </Layout.Content>
    </Layout>
  );
};

export default AppLayout;
