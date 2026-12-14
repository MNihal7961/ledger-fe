import { LockOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Empty,
  Result,
  Segmented,
  Table,
  Tag,
  Tooltip,
  Typography,
  type TableColumnsType,
} from "antd";
import { useMemo, useState, type FC } from "react";
import CodeTag from "../../components/common/CodeTag.tsx";
import {
  ActiveSelect,
  SearchInput,
} from "../../components/common/ListFilters.tsx";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import RowActions from "../../components/common/RowActions.tsx";
import StatusTag from "../../components/common/StatusTag.tsx";
import { ACCOUNT_GROUPS, accountGroup } from "../../config/masters.ts";
import {
  useAccountsQuery,
  useUpdateAccountMutation,
} from "../../hooks/api/useMasterApi.ts";
import { useConfirmActiveToggle } from "../../hooks/useConfirmActiveToggle.tsx";
import { useListControls } from "../../hooks/useListControls.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { Account, AccountGroup } from "../../interface/master.ts";
import AccountFormModal from "./AccountFormModal.tsx";
import "./Masters.scss";

type GroupFilter = AccountGroup | "all";

/** The company's chart of accounts, by group. A company has tens of accounts, so it loads them all. */
const AccountsPage: FC = () => {
  const accounts = useAccountsQuery();
  const update = useUpdateAccountMutation();
  const confirmToggle = useConfirmActiveToggle();
  const can = usePermission();
  const canManage = can("master.manage");
  const list = useListControls();
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
  const [formTarget, setFormTarget] = useState<Account | "new" | null>(null);

  const all = useMemo(() => accounts.data ?? [], [accounts.data]);

  const countByGroup = useMemo(() => {
    const counts = new Map<GroupFilter, number>([["all", all.length]]);
    for (const account of all) {
      counts.set(account.group, (counts.get(account.group) ?? 0) + 1);
    }
    return counts;
  }, [all]);

  const shown = useMemo(() => {
    const term = list.search.toLowerCase();
    return all.filter(
      (account) =>
        (groupFilter === "all" || account.group === groupFilter) &&
        (list.isActive === undefined || account.isActive === list.isActive) &&
        (!term ||
          account.code.toLowerCase().includes(term) ||
          account.name.toLowerCase().includes(term)),
    );
  }, [all, groupFilter, list.search, list.isActive]);

  const columns: TableColumnsType<Account> = [
    {
      title: "Code",
      dataIndex: "code",
      width: 110,
      responsive: ["sm"],
      render: (code: string) => <CodeTag code={code} />,
    },
    {
      title: "Account",
      key: "name",
      render: (_, account) => (
        <div className="list-cell-main">
          <Typography.Text type="secondary" className="list-cell-code">
            {account.code}
            {!account.isActive && " · Inactive"}
          </Typography.Text>
          <div className="list-cell-title">
            <Typography.Text strong>{account.name}</Typography.Text>
            {account.isSystem && (
              <Tooltip title="Used by the posting rules. It can be renamed; its group and type can't change.">
                <Tag icon={<LockOutlined />} variant="filled">
                  System
                </Tag>
              </Tooltip>
            )}
            {account.isCashBank && (
              <Tag color="cyan" variant="filled">
                Cash / bank
              </Tag>
            )}
          </div>
          {account.description && (
            <Typography.Text type="secondary" className="list-cell-sub">
              {account.description}
            </Typography.Text>
          )}
        </div>
      ),
    },
    {
      title: "Group",
      dataIndex: "group",
      responsive: ["sm"],
      render: (group: AccountGroup) => {
        const { label, color } = accountGroup(group);
        return (
          <Tag color={color} variant="outlined">
            {label}
          </Tag>
        );
      },
    },
    {
      title: "Normal balance",
      dataIndex: "normalBalance",
      responsive: ["md"],
      render: (balance: Account["normalBalance"]) => (
        <Typography.Text type="secondary">
          {balance === "debit" ? "Debit (Dr)" : "Credit (Cr)"}
        </Typography.Text>
      ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      responsive: ["sm"],
      render: (isActive: boolean) => <StatusTag active={isActive} />,
    },
    ...(canManage
      ? [
          {
            title: (
              <Typography.Text className="sr-only">Actions</Typography.Text>
            ),
            key: "actions",
            align: "right" as const,
            render: (_: unknown, account: Account) => (
              <RowActions
                name={account.name}
                isActive={account.isActive}
                onEdit={() => setFormTarget(account)}
                lockedReason={
                  account.isSystem ? "System accounts stay active" : undefined
                }
                onToggleActive={() =>
                  confirmToggle({
                    name: account.name,
                    isActive: account.isActive,
                    onConfirm: (isActive, successMessage) =>
                      update.mutateAsync({
                        id: account.id,
                        input: { isActive },
                        successMessage,
                      }),
                  })
                }
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="masters-page">
      <PageHeader
        eyebrow="Masters"
        title="Chart of accounts"
        description="Every account the company posts to, grouped as assets, liabilities, equity, income and expenses."
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New account
            </Button>
          )
        }
      />

      <div className="accounts-groups">
        <Segmented<GroupFilter>
          value={groupFilter}
          onChange={setGroupFilter}
          options={[
            { value: "all" as GroupFilter, label: "All" },
            ...ACCOUNT_GROUPS.map(({ value, plural }) => ({
              value: value as GroupFilter,
              label: plural,
            })),
          ].map(({ value, label }) => ({
            value,
            label: (
              <div className="accounts-group-option">
                <Typography.Text>{label}</Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="accounts-group-count"
                >
                  {countByGroup.get(value) ?? 0}
                </Typography.Text>
              </div>
            ),
          }))}
        />
      </div>

      <ListPanel
        title="Accounts"
        count={accounts.data ? shown.length : undefined}
        filters={
          <>
            <SearchInput
              value={list.searchInput}
              onChange={list.setSearchInput}
              placeholder="Search code or name"
            />
            <ActiveSelect value={list.active} onChange={list.setActive} />
          </>
        }
      >
        {accounts.isError ? (
          <Result
            status="error"
            title="Couldn't load accounts"
            subTitle={accounts.error.message}
            extra={
              <Button onClick={() => accounts.refetch()}>Try again</Button>
            }
          />
        ) : (
          <Table<Account>
            rowKey="id"
            columns={columns}
            dataSource={shown}
            loading={accounts.isPending}
            pagination={false}
            scroll={{ x: "max-content" }}
            rowClassName={(account) =>
              account.isActive ? "" : "list-row-inactive"
            }
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    list.filtered || groupFilter !== "all"
                      ? "No accounts match"
                      : "No accounts yet"
                  }
                />
              ),
            }}
          />
        )}
      </ListPanel>

      <AccountFormModal
        open={formTarget !== null}
        account={formTarget === "new" ? null : formTarget}
        onClose={() => setFormTarget(null)}
      />
    </div>
  );
};

export default AccountsPage;
