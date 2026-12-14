import {
  DownOutlined,
  LogoutOutlined,
  MenuOutlined,
  RightOutlined,
  StopOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Avatar,
  Button,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Tooltip,
  Typography,
  type MenuProps,
} from "antd";
import { useLayoutEffect, useRef, useState, type FC } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import AppWordmark from "../../components/common/AppWordmark.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import { useLogoutMutation } from "../../hooks/api/useAuthApi.ts";
import { useConfirmLogoutAll } from "../../hooks/useConfirmLogoutAll.tsx";
import { PATHS } from "../../routes/paths.ts";
import { getInitials } from "../../utils/format.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import BranchSwitcher from "./BranchSwitcher.tsx";
import FinancialYearChip from "./FinancialYearChip.tsx";
import SideMenu from "./SideMenu.tsx";
import "./AppLayout.scss";

/** Square tile with the company's first letter, in place of the app logo. */
const CompanyMark: FC<{ name: string; size: number }> = ({ name, size }) => (
  <div
    className="app-layout-company-mark"
    style={{ width: size, height: size, fontSize: Math.round(size * 0.5) }}
    aria-hidden="true"
  >
    <Typography.Text className="app-layout-company-letter">
      {name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?"}
    </Typography.Text>
  </div>
);

/**
 * Layout for logged-in pages: header, side menu (branch switcher on top), the page, footer.
 * Only the page area (with the footer at its end) scrolls. From 992px the menu is a sidebar with a
 * collapse bar at its bottom; below that the header button opens it in a drawer.
 */
const AppLayout: FC = () => {
  const { user, roles } = useAuth();
  const { activeBranch } = useBranch();
  // The role that applies right now: in the active branch, else the global one.
  const currentRole =
    activeBranch?.roles.join(", ") || roles[0]?.role.name || "No role";
  const logout = useLogoutMutation();
  const confirmLogoutAll = useConfirmLogoutAll();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const isDesktop = Boolean(screens.lg);

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // The page area scrolls on its own (not the window), so the browser won't reset
  // it: start each new page at the top instead of where the last one was left.
  const { pathname } = useLocation();
  const contentRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const menuItems: MenuProps["items"] = [
    { key: "profile", icon: <UserOutlined />, label: "Profile" },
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
    if (key === "profile") navigate(PATHS.profile);
    else if (key === "logout") logout.mutate();
    else if (key === "logout-all") confirmLogoutAll();
  };

  return (
    <Layout className="app-layout">
      <Layout.Header className="app-layout-header">
        <div className="app-layout-header-start">
          {/* Mobile only (hidden from 992px by CSS): opens the menu drawer. */}
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="app-layout-menu-toggle"
          />
          {/* The company the user is working in; the app's wordmark until one is chosen. */}
          <Link to={PATHS.home} className="app-layout-brand">
            {activeBranch ? (
              <>
                <CompanyMark name={activeBranch.company.name} size={32} />
                <Typography.Text
                  strong
                  className="app-layout-company"
                  ellipsis={{ tooltip: activeBranch.company.name }}
                >
                  {activeBranch.company.name}
                </Typography.Text>
              </>
            ) : (
              <AppWordmark size={32} />
            )}
          </Link>
        </div>

        <div className="app-layout-header-end">
          <FinancialYearChip />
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
              <Avatar size={32} className="app-layout-avatar">
                {user ? getInitials(user.name) : null}
              </Avatar>
              <div className="app-layout-user-text">
                <Typography.Text strong className="app-layout-user-name">
                  {user?.name}
                </Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="app-layout-user-role"
                >
                  {currentRole}
                </Typography.Text>
              </div>
              <DownOutlined className="app-layout-user-caret" />
            </Button>
          </Dropdown>
        </div>
      </Layout.Header>

      <Layout className="app-layout-body" hasSider>
        <Layout.Sider
          className="app-layout-sider"
          theme="light"
          width={240}
          collapsedWidth={72}
          collapsed={collapsed}
          trigger={null}
        >
          <div className="app-layout-sider-inner">
            {/* Branch first: everything below it works in this branch. */}
            <div className="app-layout-sider-top">
              <BranchSwitcher collapsed={collapsed} />
            </div>

            <div className="app-layout-sider-menu">
              {/* Remount on collapse/expand so open sections reset (see SideMenu). */}
              <SideMenu key={String(collapsed)} collapsed={collapsed} />
            </div>

            {/* Fixed at the bottom of the sidebar; only the menu above it scrolls. */}
            <div className="app-layout-sider-footer">
              <Tooltip
                title={collapsed ? "Expand" : undefined}
                placement="right"
              >
                <Button
                  type="text"
                  block
                  icon={
                    // One chevron: points right to expand, turns to point left to collapse.
                    <RightOutlined
                      className={
                        collapsed
                          ? "app-layout-collapse-icon"
                          : "app-layout-collapse-icon app-layout-collapse-icon-expanded"
                      }
                    />
                  }
                  onClick={() => setCollapsed((value) => !value)}
                  aria-label={collapsed ? "Expand menu" : "Collapse menu"}
                  aria-expanded={!collapsed}
                  className={
                    collapsed
                      ? "app-layout-collapse app-layout-collapse-collapsed"
                      : "app-layout-collapse"
                  }
                >
                  {collapsed ? null : "Collapse"}
                </Button>
              </Tooltip>
            </div>
          </div>
        </Layout.Sider>

        <Layout className="app-layout-main">
          {/* Scrolls as one: the page, then the footer under it. */}
          <Layout.Content ref={contentRef} className="app-layout-content">
            <div className="app-layout-page">
              <Outlet />
            </div>

            <div className="app-layout-footer">
              <Typography.Text
                type="secondary"
                className="app-layout-footer-text"
              >
                © {new Date().getFullYear()} Ledger
              </Typography.Text>
              <Typography.Text
                type="secondary"
                className="app-layout-footer-text"
              >
                Double-entry accounting for every branch
              </Typography.Text>
            </div>
          </Layout.Content>
        </Layout>
      </Layout>

      {/* Mobile menu. Closes after a link is clicked, and if the screen grows to desktop. */}
      <Drawer
        className="app-layout-drawer"
        placement="left"
        size={280}
        open={drawerOpen && !isDesktop}
        onClose={() => setDrawerOpen(false)}
        title={
          activeBranch ? (
            <div className="app-layout-brand">
              <CompanyMark name={activeBranch.company.name} size={28} />
              <Typography.Text strong className="app-layout-company" ellipsis>
                {activeBranch.company.name}
              </Typography.Text>
            </div>
          ) : (
            <AppWordmark size={28} />
          )
        }
        styles={{ body: { padding: 0 } }}
      >
        <div className="app-layout-sider-top">
          <BranchSwitcher onSwitch={() => setDrawerOpen(false)} />
        </div>
        <SideMenu onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
    </Layout>
  );
};

export default AppLayout;
