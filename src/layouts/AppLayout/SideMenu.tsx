import { Menu, type MenuProps } from "antd";
import { useMemo, useState, type FC } from "react";
import { Link, useLocation } from "react-router";
import {
  isNavGroup,
  NAV_LINKS,
  NAVIGATION,
  type NavLink,
} from "../../config/navigation.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";

type MenuItem = Required<MenuProps>["items"][number];

/** The menu entry for the current URL: the longest path that matches it. */
const findActivePath = (pathname: string): string | undefined =>
  NAV_LINKS.map((link) => link.path)
    .filter((path) =>
      path === "/"
        ? pathname === "/"
        : pathname === path || pathname.startsWith(`${path}/`),
    )
    .sort((a, b) => b.length - a.length)[0];

const toMenuLink = (link: NavLink): MenuItem => ({
  key: link.path,
  icon: link.icon,
  label: <Link to={link.path}>{link.label}</Link>,
});

/** Key of the section that holds the page at `path`, if any. */
const findGroupKey = (path: string | undefined): string | undefined => {
  const group = NAVIGATION.find(
    (item) =>
      isNavGroup(item) && item.children.some((link) => link.path === path),
  );
  return group && isNavGroup(group) ? group.key : undefined;
};

interface SideMenuProps {
  /**
   * The sidebar is collapsed to icons. Render with key={String(collapsed)} so the
   * menu starts fresh on each switch: closed when collapsed (sections show as hover
   * pop-ups), the current page's section open when expanded.
   */
  collapsed?: boolean;
  /** Called after a link is clicked, e.g. to close the mobile drawer. */
  onNavigate?: () => void;
}

/**
 * Side menu built from NAVIGATION, showing only what the user may open.
 * Only one section is open at a time: opening one closes the other.
 */
const SideMenu: FC<SideMenuProps> = ({ collapsed = false, onNavigate }) => {
  const { hasPermission } = useAuth();
  const { pathname } = useLocation();
  const activePath = findActivePath(pathname);

  const [openKeys, setOpenKeys] = useState<string[]>(() => {
    const groupKey = findGroupKey(activePath);
    return !collapsed && groupKey ? [groupKey] : [];
  });

  const handleOpenChange: MenuProps["onOpenChange"] = (keys) => {
    // antd passes every open key. Keep only the one just opened; when a section
    // is closed, `keys` already has it removed.
    const opened = keys.find((key) => !openKeys.includes(key));
    setOpenKeys(opened ? [opened] : keys);
  };

  const items = useMemo<MenuItem[]>(() => {
    // TODO: pass the active branch once the branch switcher exists.
    const allowed = (permission?: NavLink["permission"]) =>
      !permission || hasPermission(permission);

    return NAVIGATION.flatMap((item): MenuItem[] => {
      if (!isNavGroup(item)) return allowed(item.permission) ? [toMenuLink(item)] : [];

      const children = item.children
        .filter((link) => allowed(link.permission ?? item.permission))
        .map(toMenuLink);
      // Hide a section when the user can open none of its pages.
      return children.length
        ? [{ key: item.key, icon: item.icon, label: item.label, children }]
        : [];
    });
  }, [hasPermission]);

  return (
    <Menu
      mode="inline"
      items={items}
      selectedKeys={activePath ? [activePath] : []}
      openKeys={openKeys}
      onOpenChange={handleOpenChange}
      onClick={onNavigate}
      className="side-menu"
    />
  );
};

export default SideMenu;
