import {
  CheckOutlined,
  DownOutlined,
  SettingOutlined,
  ShopOutlined,
  UpOutlined,
} from "@ant-design/icons";
import {
  Button,
  Dropdown,
  Tooltip,
  Typography,
  type MenuProps,
} from "antd";
import type { FC } from "react";
import { useNavigate } from "react-router";
import { useBranch } from "../../context/branch/useBranch.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { PATHS } from "../../routes/paths.ts";
import type { MyBranch } from "../../interface/company.ts";
import "./BranchSwitcher.scss";

const MANAGE_KEY = "manage-branches";

/** Branches grouped under their company, in the order the API returns them. */
const groupByCompany = (branches: MyBranch[]) => {
  const groups = new Map<string, { name: string; branches: MyBranch[] }>();
  for (const branch of branches) {
    const group = groups.get(branch.company.id) ?? {
      name: branch.company.name,
      branches: [],
    };
    group.branches.push(branch);
    groups.set(branch.company.id, group);
  }
  return [...groups.entries()];
};

/** Square tile with the branch code, like a workspace avatar. */
const CodeTile: FC<{ code: string; size?: "md" | "sm" }> = ({
  code,
  size = "md",
}) => (
  <div
    className={`branch-tile branch-tile-${size} ${code.length > 3 ? "branch-tile-long" : ""}`}
    aria-hidden="true"
  >
    <Typography.Text className="branch-tile-text">{code}</Typography.Text>
  </div>
);

interface BranchSwitcherProps {
  /** Sidebar collapsed to icons: show only the code tile, name in a tooltip. */
  collapsed?: boolean;
  /** Called after a branch is picked, e.g. to close the mobile drawer. */
  onSwitch?: () => void;
}

/**
 * Top of the side menu: the branch the user is working in. Picking another one
 * switches every page and request to it (see BranchProvider).
 */
const BranchSwitcher: FC<BranchSwitcherProps> = ({
  collapsed = false,
  onSwitch,
}) => {
  const { branches, activeBranch, switchBranch } = useBranch();
  const can = usePermission();
  const navigate = useNavigate();
  const className = collapsed
    ? "branch-switcher branch-switcher-collapsed"
    : "branch-switcher";

  if (!activeBranch) {
    return (
      <Tooltip
        title="You don't have a role in any branch yet. Ask an administrator."
        placement="right"
      >
        <div className={`${className} branch-switcher-empty`}>
          <div className="branch-switcher-row">
            <div className="branch-tile branch-tile-md branch-tile-empty">
              <ShopOutlined />
            </div>
            {!collapsed && (
              <div className="branch-switcher-text">
                <Typography.Text strong className="branch-switcher-name">
                  No branch
                </Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="branch-switcher-company"
                >
                  Ask an administrator
                </Typography.Text>
              </div>
            )}
          </div>
        </div>
      </Tooltip>
    );
  }

  const groups = groupByCompany(branches);

  const branchItems: MenuProps["items"] = groups.map(([companyId, group]) => ({
    type: "group",
    key: companyId,
    label: group.name,
    children: group.branches.map((branch) => {
      const isActive = branch.id === activeBranch.id;
      return {
        key: branch.id,
        label: (
          <div className="branch-switcher-option">
            <CodeTile code={branch.code} size="sm" />
            <div className="branch-switcher-option-text">
              <Typography.Text strong={isActive}>{branch.name}</Typography.Text>
              <Typography.Text
                type="secondary"
                className="branch-switcher-roles"
              >
                {branch.roles.join(", ")}
              </Typography.Text>
            </div>
            {isActive && <CheckOutlined className="branch-switcher-check" />}
          </div>
        ),
      };
    }),
  }));

  // Admins get a way to add or edit branches right from the list.
  const items: MenuProps["items"] = can("company.manage", "global")
    ? [
        ...branchItems,
        { type: "divider" },
        {
          key: MANAGE_KEY,
          icon: <SettingOutlined />,
          label: "Manage companies & branches",
          className: "branch-switcher-manage",
        },
      ]
    : branchItems;

  return (
    <Dropdown
      trigger={["click"]}
      placement={collapsed ? "bottomLeft" : "bottom"}
      menu={{
        items,
        selectable: true,
        selectedKeys: [activeBranch.id],
        onClick: ({ key }) => {
          if (key === MANAGE_KEY) navigate(PATHS.companies);
          else switchBranch(key);
          onSwitch?.();
        },
        className: "branch-switcher-menu",
      }}
    >
      {/* Tooltip only when collapsed, where the name is hidden. */}
      <Tooltip
        title={
          collapsed
            ? `${activeBranch.name} (${activeBranch.code}) · Switch branch`
            : undefined
        }
        placement="right"
      >
        <Button
          type="text"
          block
          className={className}
          aria-label={`Branch: ${activeBranch.name}, ${activeBranch.company.name}. Switch branch`}
        >
          {/* One row inside the button, so antd doesn't wrap the parts separately. */}
          <div className="branch-switcher-row">
            <CodeTile code={activeBranch.code} />
            {!collapsed && (
              <>
                <div className="branch-switcher-text">
                  <Typography.Text strong className="branch-switcher-name">
                    {activeBranch.name}
                  </Typography.Text>
                  <Typography.Text
                    type="secondary"
                    className="branch-switcher-company"
                  >
                    {activeBranch.company.name}
                  </Typography.Text>
                </div>
                {/* Up/down chevrons: "pick from a list". */}
                <div className="branch-switcher-chevrons" aria-hidden="true">
                  <UpOutlined />
                  <DownOutlined />
                </div>
              </>
            )}
          </div>
        </Button>
      </Tooltip>
    </Dropdown>
  );
};

export default BranchSwitcher;
