import {
  AppstoreOutlined,
  BankOutlined,
  BarChartOutlined,
  CheckOutlined,
  FileTextOutlined,
  GlobalOutlined,
  MinusOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Empty, Tag, Typography } from "antd";
import type { FC, ReactNode } from "react";
import type { RoleAssignment } from "../../interface/auth.ts";
import "./RoleAccessList.scss";

interface ModuleDefinition {
  key: string;
  label: string;
  icon: ReactNode;
  /** Every action the backend has for this module, in display order. */
  actions: string[];
}

// The permission keys from the backend, grouped by module. Listing every action
// lets a role see what it can't do as well as what it can. A module the backend
// adds later still shows, with only the actions the role has.
const MODULES: ModuleDefinition[] = [
  {
    key: "voucher",
    label: "Vouchers",
    icon: <FileTextOutlined />,
    actions: ["view", "create", "edit", "post", "cancel", "delete"],
  },
  {
    key: "report",
    label: "Reports",
    icon: <BarChartOutlined />,
    actions: ["view"],
  },
  {
    key: "user",
    label: "Users",
    icon: <TeamOutlined />,
    actions: ["view", "manage"],
  },
  {
    key: "permission",
    label: "Roles & permissions",
    icon: <SafetyCertificateOutlined />,
    actions: ["manage"],
  },
  {
    key: "company",
    label: "Companies & branches",
    icon: <BankOutlined />,
    actions: ["manage"],
  },
];

const ACTION_LABELS: Record<string, string> = {
  view: "View",
  create: "Create",
  edit: "Edit posted",
  post: "Post",
  cancel: "Cancel",
  delete: "Delete drafts",
  manage: "Manage",
};

interface ModuleAccess extends ModuleDefinition {
  granted: Set<string>;
}

/** Every module with the actions this role has in it. */
const getModuleAccess = (permissions: string[]): ModuleAccess[] => {
  const granted = new Map<string, Set<string>>();
  for (const key of permissions) {
    const [module, action] = key.split(".");
    if (!module || !action) continue;
    granted.set(module, (granted.get(module) ?? new Set()).add(action));
  }

  const unknown: ModuleDefinition[] = [...granted.keys()]
    .filter((key) => !MODULES.some((module) => module.key === key))
    .map((key) => ({
      key,
      label: key,
      icon: <AppstoreOutlined />,
      actions: [...(granted.get(key) ?? [])],
    }));

  return [...MODULES, ...unknown].map((module) => ({
    ...module,
    granted: granted.get(module.key) ?? new Set(),
  }));
};

/** "Full access", "No access" or "2 of 6" under the module name. */
const ModuleSummary: FC<{ module: ModuleAccess }> = ({ module }) => {
  const count = module.actions.filter((action) =>
    module.granted.has(action),
  ).length;

  if (count === module.actions.length) {
    return (
      <Typography.Text type="success" className="role-access-summary">
        Full access
      </Typography.Text>
    );
  }
  return (
    <Typography.Text type="secondary" className="role-access-summary">
      {count === 0 ? "No access" : `${count} of ${module.actions.length}`}
    </Typography.Text>
  );
};

interface RoleCardProps {
  assignment: RoleAssignment;
  branchLabel: (branchId: string) => string;
}

const RoleCard: FC<RoleCardProps> = ({ assignment, branchLabel }) => {
  const isGlobal = assignment.scope === "global";
  const modules = getModuleAccess(assignment.permissions);
  const total = modules.reduce((sum, module) => sum + module.actions.length, 0);
  const granted = modules.reduce((sum, module) => sum + module.granted.size, 0);

  return (
    <div className="role-access-card">
      <div className="role-access-card-header">
        <div
          className={
            isGlobal
              ? "role-access-card-icon role-access-card-icon-global"
              : "role-access-card-icon"
          }
          aria-hidden="true"
        >
          {isGlobal ? <GlobalOutlined /> : <ShopOutlined />}
        </div>
        <div className="role-access-card-heading">
          <Typography.Text strong className="role-access-card-role">
            {assignment.role.name}
          </Typography.Text>
          <Typography.Text
            type="secondary"
            className="role-access-card-scope"
            ellipsis={{ tooltip: true }}
          >
            {isGlobal || !assignment.branchId
              ? "All branches"
              : branchLabel(assignment.branchId)}
          </Typography.Text>
        </div>
        <Tag variant="filled" className="role-access-card-count">
          {granted} of {total} permissions
        </Tag>
      </div>

      <div className="role-access-rows">
        {modules.map((module) => (
          <div key={module.key} className="role-access-row">
            <div className="role-access-module">
              <div className="role-access-module-icon" aria-hidden="true">
                {module.icon}
              </div>
              <div className="role-access-module-text">
                <Typography.Text strong className="role-access-module-label">
                  {module.label}
                </Typography.Text>
                <ModuleSummary module={module} />
              </div>
            </div>

            <div className="role-access-actions">
              {module.actions.map((action) => {
                const allowed = module.granted.has(action);
                const label = ACTION_LABELS[action] ?? action;
                return (
                  <Tag
                    key={action}
                    variant="outlined"
                    icon={allowed ? <CheckOutlined /> : <MinusOutlined />}
                    className={
                      allowed
                        ? "role-access-action role-access-action-allowed"
                        : "role-access-action role-access-action-denied"
                    }
                    aria-label={`${label}: ${allowed ? "allowed" : "not allowed"}`}
                  >
                    {label}
                  </Tag>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface RoleAccessListProps {
  roles: RoleAssignment[];
  /** Name for a branch id, e.g. "Dubai (DXB)". Defaults to the id itself. */
  branchLabel?: (branchId: string) => string;
}

/** One card per role the user holds: each module, and which of its actions are allowed. */
const RoleAccessList: FC<RoleAccessListProps> = ({
  roles,
  branchLabel = (branchId) => `Branch ${branchId}`,
}) => {
  if (roles.length === 0) {
    return <Empty description="No roles assigned yet" />;
  }

  return (
    <div className="role-access-list">
      {roles.map((assignment) => (
        <RoleCard
          key={`${assignment.scope}-${assignment.branchId ?? "global"}`}
          assignment={assignment}
          branchLabel={branchLabel}
        />
      ))}
    </div>
  );
};

export default RoleAccessList;
