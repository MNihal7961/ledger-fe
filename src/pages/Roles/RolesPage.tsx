import {
  CheckOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import {
  Button,
  Checkbox,
  Result,
  Skeleton,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FC,
} from "react";
import PageHeader from "../../components/common/PageHeader.tsx";
import { actionLabel } from "../../config/permissions.tsx";
import {
  usePermissionsQuery,
  useRolesQuery,
  useSaveRolePermissionsMutation,
} from "../../hooks/api/useRoleApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import type { Permission, Role } from "../../interface/role.ts";
import { showSuccessToast } from "../../services/api/apiToasts.ts";
import {
  effectivePermissions,
  getRoleChanges,
  groupPermissions,
  setPermissions,
  type RoleChange,
  type RoleDraft,
} from "../../utils/rolePermissions.ts";
import "./RolesPage.scss";

// Most access first; roles added later follow, by name.
const ROLE_ORDER = ["Admin", "Accountant", "Clerk", "Viewer"];
const sortRoles = (roles: Role[]) =>
  [...roles].sort((a, b) => {
    const rank = (role: Role) => {
      const index = ROLE_ORDER.indexOf(role.name);
      return index === -1 ? ROLE_ORDER.length : index;
    };
    return rank(a) - rank(b) || a.name.localeCompare(b.name);
  });

/** "Accountant and Clerk", "Accountant, Clerk and Viewer". */
const joinNames = (names: string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Admin's cells: a fixed tick, not a checkbox, since it can't be changed. */
const LockedTick: FC<{ label: string }> = ({ label }) => (
  <Tooltip title="Admin always has every permission">
    <div className="roles-grid-locked" role="img" aria-label={label}>
      <CheckOutlined />
    </div>
  </Tooltip>
);

/** What each role gains and loses, for the save confirmation. */
const ChangeSummary: FC<{
  changes: RoleChange[];
  labelOf: (key: string) => string;
}> = ({ changes, labelOf }) => (
  <div className="roles-summary">
    {changes.map(({ role, added, removed }) => (
      <div key={role.id} className="roles-summary-role">
        <Typography.Text strong>{role.name}</Typography.Text>
        <div className="roles-summary-tags">
          {added.map((key) => (
            <Tag key={key} color="success" variant="outlined">
              + {labelOf(key)}
            </Tag>
          ))}
          {removed.map((key) => (
            <Tag key={key} color="error" variant="outlined">
              − {labelOf(key)}
            </Tag>
          ))}
        </div>
      </div>
    ))}
    <Typography.Text type="secondary" className="roles-summary-note">
      Everyone with these roles gets the new access straight away.
    </Typography.Text>
  </div>
);

/**
 * Every role and what it may do, as a grid of checkboxes: one row per permission,
 * one column per role. Ticks are kept as a draft until saved; Admin is locked.
 */
const RolesPage: FC = () => {
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery();
  const save = useSaveRolePermissionsMutation();
  const confirm = useConfirmDialog();
  const [draft, setDraft] = useState<RoleDraft>({});

  const roles = useMemo(
    () => sortRoles(rolesQuery.data ?? []),
    [rolesQuery.data],
  );
  const groups = useMemo(
    () => groupPermissions(permissionsQuery.data ?? []),
    [permissionsQuery.data],
  );
  const permissionByKey = useMemo(
    () =>
      new Map<string, Permission>(
        (permissionsQuery.data ?? []).map((item) => [item.key, item]),
      ),
    [permissionsQuery.data],
  );
  const changes = useMemo(() => getRoleChanges(roles, draft), [roles, draft]);
  const changeCount = changes.reduce(
    (sum, change) => sum + change.added.length + change.removed.length,
    0,
  );
  const total = permissionByKey.size;

  // Reloading or closing the tab with unsaved ticks asks first.
  useEffect(() => {
    if (changes.length === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes.length]);

  /** "Vouchers · Post" for a key; the key itself if the server didn't list it. */
  const labelOf = (key: string) => {
    const permission = permissionByKey.get(key);
    const group = groups.find((item) => item.module.key === permission?.module);
    return permission && group
      ? `${group.module.label} · ${actionLabel(permission.action)}`
      : key;
  };

  const toggle = (role: Role, keys: string[], on: boolean) =>
    setDraft((current) => setPermissions(current, role, keys, on));

  const handleSave = () =>
    confirm({
      title: "Save permission changes?",
      icon: <SafetyCertificateOutlined />,
      tone: "warning",
      okText: "Save changes",
      content: <ChangeSummary changes={changes} labelOf={labelOf} />,
      onOk: async () => {
        try {
          await save.mutateAsync(
            changes.map(({ role, permissions }) => ({
              roleId: role.id,
              permissions,
            })),
          );
          setDraft({});
          showSuccessToast(
            `Permissions saved for ${joinNames(changes.map(({ role }) => role.name))}`,
          );
        } catch {
          // apiClient showed the error. Roles saved before it drop out of the
          // changes once the list reloads; the rest stay ticked to retry.
        }
      },
    });

  const isPending = rolesQuery.isPending || permissionsQuery.isPending;
  const error = rolesQuery.error ?? permissionsQuery.error;
  const saving = save.isPending;

  return (
    <div className="roles-page">
      <PageHeader
        eyebrow="Administration"
        title="Roles & permissions"
        description="Choose what each role may do. A user's role can differ from branch to branch."
      />

      {error ? (
        <div className="roles-panel">
          <Result
            status="error"
            title="Couldn't load roles"
            subTitle={error.message}
            extra={
              <Button
                onClick={() => {
                  void rolesQuery.refetch();
                  void permissionsQuery.refetch();
                }}
              >
                Try again
              </Button>
            }
          />
        </div>
      ) : isPending ? (
        <div className="roles-panel roles-panel-padded">
          <Skeleton active paragraph={{ rows: 10 }} />
        </div>
      ) : (
        <>
          <div className="roles-cards">
            {roles.map((role) => {
              const count = effectivePermissions(role, draft).length;
              const changed = changes.some(
                (change) => change.role.id === role.id,
              );
              return (
                <div key={role.id} className="roles-card">
                  <div className="roles-card-top">
                    <div
                      className={
                        role.editable
                          ? "roles-card-icon"
                          : "roles-card-icon roles-card-icon-locked"
                      }
                      aria-hidden="true"
                    >
                      {role.editable ? (
                        <SafetyCertificateOutlined />
                      ) : (
                        <LockOutlined />
                      )}
                    </div>
                    <Typography.Text strong className="roles-card-name">
                      {role.name}
                    </Typography.Text>
                    {changed ? (
                      <Tag color="processing" className="roles-card-tag">
                        Unsaved
                      </Tag>
                    ) : (
                      !role.editable && (
                        <Tag className="roles-card-tag">Locked</Tag>
                      )
                    )}
                  </div>
                  <Typography.Text
                    type="secondary"
                    className="roles-card-description"
                  >
                    {role.description}
                  </Typography.Text>
                  <div className="roles-card-meter" aria-hidden="true">
                    <div
                      className="roles-card-meter-fill"
                      style={{ width: total ? `${(count / total) * 100}%` : 0 }}
                    />
                  </div>
                  <Typography.Text
                    type="secondary"
                    className="roles-card-count"
                  >
                    {count} of {total} permissions
                  </Typography.Text>
                </div>
              );
            })}
          </div>

          <div className="roles-panel">
            <div className="roles-panel-header">
              <div className="roles-panel-heading">
                <Typography.Title level={5} className="roles-panel-title">
                  Permissions by role
                </Typography.Title>
                <Typography.Text
                  type="secondary"
                  className="roles-panel-description"
                >
                  Tick what each role may do. A module's row turns all of its
                  permissions on or off at once.
                </Typography.Text>
              </div>
              <div className="roles-legend" aria-hidden="true">
                <div className="roles-legend-item">
                  <div className="roles-legend-swatch roles-legend-on">
                    <CheckOutlined />
                  </div>
                  <Typography.Text type="secondary">Allowed</Typography.Text>
                </div>
                <div className="roles-legend-item">
                  <div className="roles-legend-swatch roles-legend-locked">
                    <CheckOutlined />
                  </div>
                  <Typography.Text type="secondary">
                    Always (Admin)
                  </Typography.Text>
                </div>
                <div className="roles-legend-item">
                  <div className="roles-legend-swatch roles-legend-changed" />
                  <Typography.Text type="secondary">
                    Not saved yet
                  </Typography.Text>
                </div>
              </div>
            </div>

            <div className="roles-grid-scroll">
              <div
                className="roles-grid"
                role="table"
                aria-label="Permissions by role"
                style={{ "--roles-count": roles.length } as CSSProperties}
              >
                <div className="roles-grid-row roles-grid-head" role="row">
                  <div className="roles-grid-label" role="columnheader">
                    <Typography.Text
                      type="secondary"
                      className="roles-grid-head-text"
                    >
                      Permission
                    </Typography.Text>
                  </div>
                  {roles.map((role) => (
                    <div
                      key={role.id}
                      className="roles-grid-role"
                      role="columnheader"
                    >
                      <div className="roles-grid-role-name">
                        {!role.editable && (
                          <LockOutlined
                            className="roles-grid-lock"
                            aria-label="Locked"
                          />
                        )}
                        <Typography.Text strong>{role.name}</Typography.Text>
                      </div>
                      <Typography.Text
                        type="secondary"
                        className="roles-grid-role-count"
                      >
                        {effectivePermissions(role, draft).length} of {total}
                      </Typography.Text>
                    </div>
                  ))}
                </div>

                {groups.map(({ module, permissions }) => {
                  const keys = permissions.map((item) => item.key);
                  return (
                    <div
                      key={module.key}
                      className="roles-grid-group"
                      role="rowgroup"
                    >
                      <div
                        className="roles-grid-row roles-grid-module"
                        role="row"
                      >
                        <div className="roles-grid-label" role="rowheader">
                          <div
                            className="roles-grid-module-icon"
                            aria-hidden="true"
                          >
                            {module.icon}
                          </div>
                          <Typography.Text
                            strong
                            className="roles-grid-module-name"
                          >
                            {module.label}
                          </Typography.Text>
                          <Typography.Text
                            type="secondary"
                            className="roles-grid-module-count"
                          >
                            {permissions.length}
                          </Typography.Text>
                        </div>
                        {roles.map((role) => {
                          if (!role.editable) {
                            return (
                              <div
                                key={role.id}
                                className="roles-grid-cell"
                                role="cell"
                              >
                                <LockedTick
                                  label={`${role.name}: every ${module.label} permission, always`}
                                />
                              </div>
                            );
                          }
                          const granted = new Set(
                            effectivePermissions(role, draft),
                          );
                          const have = keys.filter((key) =>
                            granted.has(key),
                          ).length;
                          return (
                            <div
                              key={role.id}
                              className="roles-grid-cell"
                              role="cell"
                            >
                              <Checkbox
                                checked={have === keys.length}
                                indeterminate={have > 0 && have < keys.length}
                                disabled={saving}
                                onChange={(event) =>
                                  toggle(role, keys, event.target.checked)
                                }
                                aria-label={`${role.name}: every ${module.label} permission`}
                              />
                            </div>
                          );
                        })}
                      </div>

                      {permissions.map((permission) => (
                        <div
                          key={permission.key}
                          className="roles-grid-row"
                          role="row"
                        >
                          <div
                            className="roles-grid-label roles-grid-permission"
                            role="rowheader"
                          >
                            <Typography.Text className="roles-grid-permission-name">
                              {permission.description}
                            </Typography.Text>
                            <Typography.Text
                              type="secondary"
                              className="roles-grid-permission-key"
                            >
                              {actionLabel(permission.action)} ·{" "}
                              {permission.key}
                            </Typography.Text>
                          </div>
                          {roles.map((role) => {
                            if (!role.editable) {
                              return (
                                <div
                                  key={role.id}
                                  className="roles-grid-cell"
                                  role="cell"
                                >
                                  <LockedTick
                                    label={`${role.name}: ${permission.description}, always`}
                                  />
                                </div>
                              );
                            }
                            const checked = effectivePermissions(
                              role,
                              draft,
                            ).includes(permission.key);
                            const changed =
                              checked !==
                              role.permissions.includes(permission.key);
                            return (
                              <div
                                key={role.id}
                                className={
                                  changed
                                    ? "roles-grid-cell roles-grid-cell-changed"
                                    : "roles-grid-cell"
                                }
                                role="cell"
                              >
                                <Checkbox
                                  checked={checked}
                                  disabled={saving}
                                  onChange={(event) =>
                                    toggle(
                                      role,
                                      [permission.key],
                                      event.target.checked,
                                    )
                                  }
                                  aria-label={`${role.name}: ${permission.description}`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {changes.length > 0 && (
            <div className="roles-savebar" role="status">
              <div className="roles-savebar-text">
                <Typography.Text strong>
                  {changeCount} unsaved{" "}
                  {changeCount === 1 ? "change" : "changes"}
                </Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="roles-savebar-roles"
                >
                  {joinNames(changes.map(({ role }) => role.name))}
                </Typography.Text>
              </div>
              <div className="roles-savebar-actions">
                <Button
                  icon={<UndoOutlined />}
                  onClick={() => setDraft({})}
                  disabled={saving}
                >
                  Discard
                </Button>
                <Button type="primary" onClick={handleSave} loading={saving}>
                  Save changes
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RolesPage;
