import {
  DownOutlined,
  SearchOutlined,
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
import { useEffect, useLayoutEffect, useRef, useState, type FC } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router";
import AppLogo from "../../components/common/AppLogo.tsx";
import AppWordmark from "../../components/common/AppWordmark.tsx";
import { NAV_LINKS } from "../../config/navigation.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import { useLogoutMutation } from "../../hooks/api/useAuthApi.ts";
import { useConfirmLogoutAll } from "../../hooks/useConfirmLogoutAll.tsx";
import { PATHS } from "../../routes/paths.ts";
import { getInitials } from "../../utils/format.ts";
import { navTrail } from "../../utils/navTrail.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import BranchSwitcher from "./BranchSwitcher.tsx";
import CommandPalette from "./CommandPalette.tsx";
import FinancialYearChip from "./FinancialYearChip.tsx";
import SideMenu from "./SideMenu.tsx";
import "./AppLayout.scss";

/**
 * Layout for logged-in pages: a full-height sidebar (logo, workspace switcher, menu) and
 * a main column with the top bar and the page. Only the page area scrolls. From 992px the
 * menu is a sidebar with a collapse bar at its bottom; below that the top bar's button
 * opens it in a drawer. ⌘K / Ctrl+K opens the command palette anywhere.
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
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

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

  // The product's mark; the company and branch are in the workspace switcher below.
  const brand = (compact: boolean) => (
    <Link
      to={PATHS.home}
      className="app-layout-brand"
      aria-label="Ledger, dashboard"
    >
      {compact ? <AppLogo size={30} /> : <AppWordmark size={30} />}
    </Link>
  );
  const trail = navTrail(pathname, NAV_LINKS);

  return (
    <Layout className="app-layout" hasSider>
      <Layout.Sider
        className="app-layout-sider"
        theme="light"
        width={240}
        collapsedWidth={72}
        collapsed={collapsed}
        trigger={null}
      >
        <div className="app-layout-sider-inner">
          <div className="app-layout-sider-brand">{brand(collapsed)}</div>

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
            <Tooltip title={collapsed ? "Expand" : undefined} placement="right">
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
            {/* Mobile: the brand, as the sidebar is hidden. Desktop: where you are. */}
            <div className="app-layout-header-brand">{brand(false)}</div>
            {trail.length > 0 && (
              <nav aria-label="Breadcrumb" className="app-layout-trail">
                <ol>
                  {trail.map((label, index) => (
                    <li
                      key={label}
                      aria-current={
                        index === trail.length - 1 ? "page" : undefined
                      }
                    >
                      {label}
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </div>

          <div className="app-layout-header-end">
            <button
              type="button"
              className="app-layout-search"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search or jump to a page"
              aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
            >
              <SearchOutlined />
              <span className="app-layout-search-text">Search or jump to…</span>
              <kbd className="app-layout-search-kbd">
                {isMac ? "⌘K" : "Ctrl K"}
              </kbd>
            </button>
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

        {/* The only scrolling area. */}
        <Layout.Content ref={contentRef} className="app-layout-content">
          <div className="app-layout-page">
            <Outlet />
          </div>
        </Layout.Content>
      </Layout>

      {/* Mobile menu. Closes after a link is clicked, and if the screen grows to desktop. */}
      <Drawer
        className="app-layout-drawer"
        placement="left"
        size={280}
        open={drawerOpen && !isDesktop}
        onClose={() => setDrawerOpen(false)}
        title={<AppWordmark size={28} />}
        styles={{ body: { padding: 0 } }}
      >
        <div className="app-layout-sider-top">
          <BranchSwitcher onSwitch={() => setDrawerOpen(false)} />
        </div>
        <SideMenu onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </Layout>
  );
};

export default AppLayout;
