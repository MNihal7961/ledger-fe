import { Menu, type MenuProps } from "antd";
import { useMemo, useState, type FC } from "react";
import { Link, useLocation } from "react-router";
import {
  isNavGroup,
  NAV_LINKS,
  NAVIGATION,
  type NavLink,
} from "../../config/navigation.tsx";
import { usePermission } from "../../hooks/usePermission.ts";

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
  const can = usePermission();
  const { pathname } = useLocation();
  const activePath = findActivePath(pathname);
  const activeGroup = findGroupKey(activePath);

  const [openKeys, setOpenKeys] = useState<string[]>(() =>
    !collapsed && activeGroup ? [activeGroup] : [],
  );

  // Follow the URL: however the user got to a page (menu, quick link, branch
  // switcher, back button), open the section that holds it, or close every
  // section for a page outside them (the dashboard). Done while rendering, not in
  // an effect, so the menu never draws with the old section open.
  const [shownGroup, setShownGroup] = useState(activeGroup);
  if (activeGroup !== shownGroup) {
    setShownGroup(activeGroup);
    if (!collapsed) setOpenKeys(activeGroup ? [activeGroup] : []);
  }

  const handleClick: MenuProps["onClick"] = ({ keyPath }) => {
    // A top-level page (no section in its path) closes any open section, even
    // when it is the page already shown and the URL doesn't change.
    if (keyPath.length === 1) setOpenKeys([]);
    onNavigate?.();
  };

  const handleOpenChange: MenuProps["onOpenChange"] = (keys) => {
    // antd passes every open key. Keep only the one just opened; when a section
    // is closed, `keys` already has it removed.
    const opened = keys.find((key) => !openKeys.includes(key));
    setOpenKeys(opened ? [opened] : keys);
  };

  const items = useMemo<MenuItem[]>(() => {
    const allowed = ({ permission, scope }: Pick<NavLink, "permission" | "scope">) =>
      !permission || can(permission, scope);

    return NAVIGATION.flatMap((item): MenuItem[] => {
      if (!isNavGroup(item)) return allowed(item) ? [toMenuLink(item)] : [];

      const children = item.children
        .filter((link) =>
          allowed({
            permission: link.permission ?? item.permission,
            scope: link.scope ?? item.scope,
          }),
        )
        .map(toMenuLink);
      // Hide a section when the user can open none of its pages.
      return children.length
        ? [{ key: item.key, icon: item.icon, label: item.label, children }]
        : [];
    });
  }, [can]);

  return (
    <Menu
      mode="inline"
      items={items}
      selectedKeys={activePath ? [activePath] : []}
      openKeys={openKeys}
      onOpenChange={handleOpenChange}
      onClick={handleClick}
      className="side-menu"
    />
  );
};

export default SideMenu;
