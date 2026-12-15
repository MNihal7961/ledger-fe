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

// the longest matching path wins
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

const findGroupKey = (path: string | undefined): string | undefined => {
  const group = NAVIGATION.find(
    (item) =>
      isNavGroup(item) && item.children.some((link) => link.path === path),
  );
  return group && isNavGroup(group) ? group.key : undefined;
};

interface SideMenuProps {
  // render with key={String(collapsed)} so the menu starts fresh on each switch:
  // closed when collapsed (hover pop-ups), the current section open when expanded
  collapsed?: boolean;
  // e.g. to close the mobile drawer
  onNavigate?: () => void;
}

// shows only what the user may open, one section at a time
const SideMenu: FC<SideMenuProps> = ({ collapsed = false, onNavigate }) => {
  const can = usePermission();
  const { pathname } = useLocation();
  const activePath = findActivePath(pathname);
  const activeGroup = findGroupKey(activePath);

  const [openKeys, setOpenKeys] = useState<string[]>(() =>
    !collapsed && activeGroup ? [activeGroup] : [],
  );

  // open the section holding the URL however the user got there, none for the dashboard
  // done while rendering, not in an effect, so the old section never draws open
  const [shownGroup, setShownGroup] = useState(activeGroup);
  if (activeGroup !== shownGroup) {
    setShownGroup(activeGroup);
    if (!collapsed) setOpenKeys(activeGroup ? [activeGroup] : []);
  }

  const handleClick: MenuProps["onClick"] = ({ keyPath }) => {
    // a top-level page closes any open section, even when the URL doesn't change
    if (keyPath.length === 1) setOpenKeys([]);
    onNavigate?.();
  };

  const handleOpenChange: MenuProps["onOpenChange"] = (keys) => {
    // antd passes every open key, keep only the one just opened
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
      // hide a section when the user can open none of its pages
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
