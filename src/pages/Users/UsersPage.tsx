import {
  CheckCircleOutlined,
  EditOutlined,
  GlobalOutlined,
  MoreOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  StopOutlined,
} from "@ant-design/icons";
import {
  Avatar,
  Button,
  Dropdown,
  Empty,
  Input,
  Result,
  Select,
  Table,
  Tag,
  Tooltip,
  Typography,
  type MenuProps,
  type TableColumnsType,
} from "antd";
import { useState, type FC } from "react";
import PageHeader from "../../components/common/PageHeader.tsx";
import UserStatusTag from "../../components/common/UserStatusTag.tsx";
import { USER_STATUS_OPTIONS } from "../../config/userStatus.ts";
import { useAuth } from "../../context/auth/useAuth.ts";
import {
  useUpdateUserMutation,
  useUsersQuery,
} from "../../hooks/api/useUserApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import { useDebouncedValue } from "../../hooks/useDebouncedValue.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type {
  ManagedUser,
  UserAssignment,
  UserStatus,
} from "../../interface/user.ts";
import { formatDateTime, getInitials } from "../../utils/format.ts";
import UserFormModal from "./UserFormModal.tsx";
import UserRolesModal from "./UserRolesModal.tsx";
import "./UsersPage.scss";

const PAGE_SIZE = 20;

/** The roles a user holds: the global one first, then one tag per branch. */
const RoleTags: FC<{ assignments: UserAssignment[] }> = ({ assignments }) => {
  if (assignments.length === 0) {
    return (
      <Typography.Text type="secondary" className="users-no-roles">
        No roles
      </Typography.Text>
    );
  }
  const sorted = [...assignments].sort(
    (a, b) => Number(b.scope === "global") - Number(a.scope === "global"),
  );
  return (
    <div className="users-roles">
      {sorted.map((assignment) =>
        assignment.scope === "global" || !assignment.branch ? (
          <Tag
            key={assignment.id}
            color="blue"
            variant="filled"
            icon={<GlobalOutlined />}
            className="users-role"
          >
            {assignment.role.name} · All branches
          </Tag>
        ) : (
          <Tooltip
            key={assignment.id}
            title={`${assignment.branch.name}${assignment.company ? ` · ${assignment.company.name}` : ""}`}
          >
            <Tag variant="outlined" className="users-role">
              {assignment.role.name} · {assignment.branch.code}
            </Tag>
          </Tooltip>
        ),
      )}
    </div>
  );
};

/** Status changes offered for a user, as menu items. */
const statusItems = (status: UserStatus): NonNullable<MenuProps["items"]> => [
  ...(status !== "active"
    ? [
        {
          key: "status:active",
          icon: <CheckCircleOutlined />,
          label: "Activate",
        },
      ]
    : []),
  ...(status !== "inactive"
    ? [
        {
          key: "status:inactive",
          icon: <PauseCircleOutlined />,
          label: "Deactivate",
        },
      ]
    : []),
  ...(status !== "suspended"
    ? [
        {
          key: "status:suspended",
          icon: <StopOutlined />,
          label: "Suspend",
          danger: true,
        },
      ]
    : []),
];

const STATUS_CONFIRM: Record<
  UserStatus,
  {
    verb: string;
    done: string;
    note: string;
    tone: "primary" | "warning" | "danger";
  }
> = {
  active: {
    verb: "Activate",
    done: "activated",
    note: "They can log in again with their roles as they are.",
    tone: "primary",
  },
  inactive: {
    verb: "Deactivate",
    done: "deactivated",
    note: "They're logged out everywhere and can't log in until activated again.",
    tone: "warning",
  },
  suspended: {
    verb: "Suspend",
    done: "suspended",
    note: "They're logged out everywhere at once and can't log in until activated again.",
    tone: "danger",
  },
};

/** Every user, with their roles in each branch. Needs user.view; changes need user.manage. */
const UsersPage: FC = () => {
  const { user: me } = useAuth();
  const can = usePermission();
  const canManage = can("user.manage", "global");
  const confirm = useConfirmDialog();
  const updateUser = useUpdateUserMutation();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<UserStatus | undefined>();
  const search = useDebouncedValue(searchInput.trim());

  const users = useUsersQuery({
    page,
    limit: PAGE_SIZE,
    search: search || undefined,
    status,
  });

  // null = closed; "new" = creating; a user = editing them.
  const [formTarget, setFormTarget] = useState<ManagedUser | "new" | null>(
    null,
  );
  const [rolesTarget, setRolesTarget] = useState<ManagedUser | null>(null);

  const confirmStatus = (user: ManagedUser, next: UserStatus) => {
    const { verb, done, note, tone } = STATUS_CONFIRM[next];
    confirm({
      title: `${verb} ${user.name}?`,
      content: note,
      icon:
        next === "active" ? (
          <CheckCircleOutlined />
        ) : next === "inactive" ? (
          <PauseCircleOutlined />
        ) : (
          <StopOutlined />
        ),
      tone,
      okText: verb,
      onOk: () =>
        updateUser
          .mutateAsync({
            userId: user.id,
            input: { status: next },
            successMessage: `${user.name} ${done}`,
          })
          .catch(() => undefined), // apiClient showed the error; just close
    });
  };

  const columns: TableColumnsType<ManagedUser> = [
    {
      title: "User",
      key: "user",
      render: (_, user) => (
        <div className="users-cell-main">
          <Avatar size={36} className="users-avatar">
            {getInitials(user.name)}
          </Avatar>
          <div className="users-cell-text">
            <div className="users-cell-title">
              <Typography.Text strong ellipsis={{ tooltip: user.name }}>
                {user.name}
              </Typography.Text>
              {user.id === me?.id && (
                <Tag color="blue" variant="filled" className="users-you">
                  You
                </Tag>
              )}
            </div>
            <Typography.Text type="secondary" className="users-cell-sub">
              {user.email}
            </Typography.Text>
          </div>
        </div>
      ),
    },
    {
      title: "Roles",
      key: "roles",
      responsive: ["md"],
      render: (_, user) => <RoleTags assignments={user.assignments} />,
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (value: UserStatus) => <UserStatusTag status={value} />,
    },
    {
      title: "Last login",
      dataIndex: "lastLoginAt",
      responsive: ["lg"],
      render: (value: string | null) =>
        value ? (
          formatDateTime(value)
        ) : (
          <Typography.Text type="secondary">Never</Typography.Text>
        ),
    },
    ...(canManage
      ? [
          {
            title: (
              <Typography.Text className="sr-only">Actions</Typography.Text>
            ),
            key: "actions",
            align: "right" as const,
            render: (_: unknown, user: ManagedUser) => {
              const isSelf = user.id === me?.id;
              return (
                <div className="users-actions">
                  <Tooltip
                    title={
                      isSelf ? "You can't change your own roles" : undefined
                    }
                  >
                    <Button
                      size="small"
                      icon={<SafetyCertificateOutlined />}
                      disabled={isSelf}
                      onClick={() => setRolesTarget(user)}
                      className="users-roles-button"
                    >
                      Roles
                    </Button>
                  </Tooltip>
                  <Dropdown
                    trigger={["click"]}
                    placement="bottomRight"
                    menu={{
                      items: [
                        {
                          key: "edit",
                          icon: <EditOutlined />,
                          label: "Edit details",
                        },
                        // Phones hide the Roles button; offer it here instead.
                        ...(isSelf
                          ? []
                          : [
                              {
                                key: "roles",
                                icon: <SafetyCertificateOutlined />,
                                label: "Manage roles",
                                className: "users-roles-menu-item",
                              },
                              { type: "divider" as const },
                              ...statusItems(user.status),
                            ]),
                      ],
                      onClick: ({ key }) => {
                        if (key === "edit") setFormTarget(user);
                        else if (key === "roles") setRolesTarget(user);
                        else if (key.startsWith("status:")) {
                          confirmStatus(user, key.slice(7) as UserStatus);
                        }
                      },
                    }}
                  >
                    <Button
                      size="small"
                      type="text"
                      icon={<MoreOutlined />}
                      aria-label={`More actions for ${user.name}`}
                    />
                  </Dropdown>
                </div>
              );
            },
          },
        ]
      : []),
  ];

  const total = users.data?.pagination.total ?? 0;
  const filtered = Boolean(search || status);

  return (
    <div className="users-page">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Everyone who can log in, and the role they have in each branch."
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New user
            </Button>
          )
        }
      />

      <div className="users-panel">
        <div className="users-toolbar">
          <div className="users-toolbar-heading">
            <Typography.Title level={5} className="users-toolbar-title">
              All users
            </Typography.Title>
            {users.data && (
              <Tag variant="filled" className="users-count">
                {total}
              </Tag>
            )}
          </div>
          <div className="users-filters">
            <Input
              allowClear
              prefix={<SearchOutlined className="users-search-icon" />}
              placeholder="Search name or email"
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
              }}
              className="users-search"
              aria-label="Search users"
            />
            <Select
              allowClear
              placeholder="All statuses"
              value={status}
              options={USER_STATUS_OPTIONS}
              onChange={(value?: UserStatus) => {
                setStatus(value);
                setPage(1);
              }}
              className="users-status-filter"
              aria-label="Filter by status"
            />
          </div>
        </div>

        {users.isError ? (
          <Result
            status="error"
            title="Couldn't load users"
            subTitle={users.error.message}
            extra={<Button onClick={() => users.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<ManagedUser>
            rowKey="id"
            columns={columns}
            dataSource={users.data?.users}
            loading={
              users.isPending || (users.isFetching && users.isPlaceholderData)
            }
            scroll={{ x: "max-content" }}
            rowClassName={(user) =>
              user.status === "active" ? "" : "users-row-inactive"
            }
            pagination={{
              current: page,
              pageSize: PAGE_SIZE,
              total,
              showSizeChanger: false,
              hideOnSinglePage: true,
              onChange: setPage,
              showTotal: (count, [from, to]) => `${from}–${to} of ${count}`,
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={filtered ? "No users match" : "No users yet"}
                />
              ),
            }}
          />
        )}
      </div>

      <UserFormModal
        open={formTarget !== null}
        user={formTarget === "new" ? null : formTarget}
        currentUserId={me?.id}
        onClose={() => setFormTarget(null)}
      />
      <UserRolesModal
        open={rolesTarget !== null}
        user={rolesTarget}
        onClose={() => setRolesTarget(null)}
      />
    </div>
  );
};

export default UsersPage;
