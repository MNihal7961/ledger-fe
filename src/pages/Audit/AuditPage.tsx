import { CloseOutlined, DownloadOutlined } from "@ant-design/icons";
import {
  Button,
  DatePicker,
  Empty,
  Result,
  Select,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from "antd";
import type { Dayjs } from "dayjs";
import { useEffect, useState, type FC } from "react";
import { Link, useSearchParams } from "react-router";
import ChangesTable from "../../components/audit/ChangesTable.tsx";
import ListPanel from "../../components/common/ListPanel.tsx";
import { SearchInput } from "../../components/common/ListFilters.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import {
  AUDIT_ACTION_INFO,
  type AuditTone,
} from "../../config/auditActions.tsx";
import { voucherType } from "../../config/voucherTypes.tsx";
import { useBranch } from "../../context/branch/useBranch.ts";
import {
  useAuditLogsQuery,
  useExportAuditLogsMutation,
} from "../../hooks/api/useAuditApi.ts";
import { useUsersQuery } from "../../hooks/api/useUserApi.ts";
import { useDebouncedValue } from "../../hooks/useDebouncedValue.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { AuditAction, AuditLog } from "../../interface/audit.ts";
import {
  AUDIT_ACTIONS,
  auditSearch,
  EMPTY_AUDIT_SEARCH,
  readAuditSearch,
  toAuditFilters,
  toAuditParams,
  voucherTypeOfLabel,
  type AuditSearch,
} from "../../utils/auditLog.ts";
import { fromDayjs, toDayjs } from "../../utils/calendarDate.ts";
import { formatDateTime } from "../../utils/format.ts";
import "../../components/common/ListPanel.scss";
import "./Audit.scss";

const PAGE_SIZE = 25;

const TAG_COLOR: Record<AuditTone, string> = {
  neutral: "default",
  primary: "blue",
  success: "green",
  warning: "gold",
  danger: "red",
};

const ACTION_OPTIONS = (["Vouchers", "Sign-in"] as const).map((group) => ({
  label: group,
  title: group,
  options: AUDIT_ACTIONS.filter(
    (action) => AUDIT_ACTION_INFO[action].group === group,
  ).map((action) => ({
    value: action,
    label: AUDIT_ACTION_INFO[action].label,
  })),
}));

const ActionTag: FC<{ action: AuditAction }> = ({ action }) => {
  const info = AUDIT_ACTION_INFO[action];
  return (
    <Tag color={TAG_COLOR[info.tone]} icon={info.icon} className="audit-tag">
      {info.label}
    </Tag>
  );
};

// Mounted only for people who may list users.
const UserFilter: FC<{
  value: string | null;
  onChange: (value: string | null) => void;
}> = ({ value, onChange }) => {
  const users = useUsersQuery({ page: 1, limit: 100 });
  return (
    <Select
      allowClear
      showSearch={{ optionFilterProp: "label" }}
      placeholder="Anyone"
      value={value ?? undefined}
      onChange={(next?: string) => onChange(next ?? null)}
      loading={users.isPending}
      options={(users.data?.users ?? []).map((user) => ({
        value: user.id,
        label: user.name,
      }))}
      className="list-filter audit-filter-user"
      aria-label="Filter by user"
    />
  );
};

/**
 * The audit trail: every voucher change and sign-in across all branches, newest
 * first, with who, when, where from and what changed. Filters live in the address;
 * Export downloads the same filtered entries as CSV.
 */
const AuditPage: FC = () => {
  const can = usePermission();
  const { branches, activeBranch } = useBranch();
  const [params, setParams] = useSearchParams();
  const search = readAuditSearch(params);
  const update = (change: Partial<AuditSearch>) =>
    setParams(auditSearch({ ...search, page: 1, ...change }));

  // The search box updates the address once typing pauses.
  const [searchText, setSearchText] = useState(search.search);
  const debouncedSearch = useDebouncedValue(searchText.trim(), 400);
  useEffect(() => {
    if (debouncedSearch !== search.search.trim()) {
      update({ search: debouncedSearch });
    }
    // Only typing should trigger this, not every address change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const apiParams = toAuditParams(search, PAGE_SIZE);
  const logs = useAuditLogsQuery(apiParams);
  const exporter = useExportAuditLogsMutation();
  const total = logs.data?.pagination.total ?? 0;
  const filtered =
    Boolean(search.search) ||
    search.actions.length > 0 ||
    Boolean(search.userId || search.branchId) ||
    Boolean(search.dateFrom || search.dateTo);

  // Drafts deleted later have no page to open (as far as this page of entries shows).
  const deletedIds = new Set(
    (logs.data?.logs ?? [])
      .filter((log) => log.action === "voucher.delete" && log.entity.id)
      .map((log) => log.entity.id),
  );

  const entityCell = (log: AuditLog) => {
    const type =
      log.entity.type === "voucher"
        ? voucherTypeOfLabel(log.entity.label)
        : null;
    // A voucher opens on its history, if it still exists and is in this branch.
    const linkable =
      type &&
      log.entity.id &&
      !deletedIds.has(log.entity.id) &&
      log.branch?.id === activeBranch?.id;
    return (
      <div className="list-cell-main audit-entity">
        {log.entity.type === "voucher" ? (
          linkable ? (
            <Link
              to={`${voucherType(type).path}/${log.entity.id}?tab=history`}
              className="audit-link"
            >
              {log.entity.label}
            </Link>
          ) : (
            <Typography.Text>{log.entity.label}</Typography.Text>
          )
        ) : (
          <Typography.Text type="secondary">Account sign-in</Typography.Text>
        )}
        {log.note && (
          <Typography.Text
            type="secondary"
            className="list-cell-sub audit-note"
          >
            {log.note}
          </Typography.Text>
        )}
      </div>
    );
  };

  const columns: TableColumnsType<AuditLog> = [
    {
      title: "When",
      key: "at",
      render: (_, log) => (
        <div className="list-cell-main audit-when">
          <Typography.Text className="audit-time">
            {formatDateTime(log.at)}
          </Typography.Text>
          {/* Phones: the action and who, under the time. */}
          <span className="list-cell-code audit-when-more">
            <ActionTag action={log.action} />
            {log.user?.name ?? log.email ?? ""}
          </span>
        </div>
      ),
    },
    {
      title: "Action",
      key: "action",
      responsive: ["sm"],
      render: (_, log) => <ActionTag action={log.action} />,
    },
    {
      title: "User",
      key: "user",
      responsive: ["sm"],
      render: (_, log) =>
        log.user ? (
          <div className="list-cell-main">
            <Typography.Text>{log.user.name}</Typography.Text>
            <Typography.Text type="secondary" className="list-cell-sub">
              {log.user.email}
            </Typography.Text>
          </div>
        ) : (
          <div className="list-cell-main">
            <Typography.Text type="secondary">No account</Typography.Text>
            {log.email && (
              <Typography.Text type="secondary" className="list-cell-sub">
                {log.email}
              </Typography.Text>
            )}
          </div>
        ),
    },
    {
      title: "Branch",
      key: "branch",
      responsive: ["lg"],
      render: (_, log) =>
        log.branch ? (
          <Typography.Text title={log.branch.name}>
            {log.branch.code}
          </Typography.Text>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      title: "Voucher / detail",
      key: "entity",
      render: (_, log) => entityCell(log),
    },
    {
      title: "IP address",
      key: "ip",
      responsive: ["xl"],
      render: (_, log) => (
        <Typography.Text
          type="secondary"
          className="audit-ip"
          title={log.userAgent ?? undefined}
        >
          {log.ipAddress ?? "—"}
        </Typography.Text>
      ),
    },
  ];

  const range: [Dayjs | null, Dayjs | null] = [
    search.dateFrom ? toDayjs(search.dateFrom) : null,
    search.dateTo ? toDayjs(search.dateTo) : null,
  ];

  return (
    <div className="audit-page">
      <PageHeader
        eyebrow="Audit"
        title="Audit trail"
        description="Every voucher change and sign-in, in every branch, newest first. Entries are only ever added: nobody can edit or delete them."
        actions={
          <Button
            icon={<DownloadOutlined />}
            loading={exporter.isPending}
            disabled={total === 0}
            onClick={() => exporter.mutate(toAuditFilters(search))}
          >
            Export CSV
          </Button>
        }
      />

      <ListPanel
        title="Entries"
        count={logs.data ? total : undefined}
        filters={
          <>
            <SearchInput
              value={searchText}
              onChange={setSearchText}
              placeholder="Voucher number, email or note"
            />
            <Select
              mode="multiple"
              allowClear
              maxTagCount="responsive"
              placeholder="All actions"
              showSearch={{ optionFilterProp: "label" }}
              value={search.actions}
              onChange={(actions) => update({ actions })}
              options={ACTION_OPTIONS}
              className="list-filter audit-filter-actions"
              aria-label="Filter by action"
            />
            {can("user.view", "global") && (
              <UserFilter
                value={search.userId}
                onChange={(userId) => update({ userId })}
              />
            )}
            <Select
              allowClear
              placeholder="All branches"
              value={search.branchId ?? undefined}
              onChange={(branchId?: string) =>
                update({ branchId: branchId ?? null })
              }
              options={branches.map((branch) => ({
                value: branch.id,
                label: `${branch.code} · ${branch.name}`,
              }))}
              className="list-filter"
              aria-label="Filter by branch"
            />
            <DatePicker.RangePicker
              value={range}
              allowEmpty={[true, true]}
              placeholder={["From", "To"]}
              onChange={(dates) =>
                update({
                  dateFrom: dates?.[0] ? fromDayjs(dates[0]) : null,
                  dateTo: dates?.[1] ? fromDayjs(dates[1]) : null,
                })
              }
              className="audit-filter-range"
              aria-label="Filter by date"
            />
            {filtered && (
              <Button
                type="text"
                icon={<CloseOutlined />}
                onClick={() => {
                  setSearchText("");
                  update(EMPTY_AUDIT_SEARCH);
                }}
              >
                Clear
              </Button>
            )}
          </>
        }
      >
        {logs.isError ? (
          <Result
            status="error"
            title="Couldn't load the audit trail"
            subTitle={logs.error.message}
            extra={<Button onClick={() => logs.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<AuditLog>
            rowKey="id"
            columns={columns}
            dataSource={logs.data?.logs}
            loading={
              logs.isPending || (logs.isFetching && logs.isPlaceholderData)
            }
            scroll={{ x: "max-content" }}
            expandable={{
              rowExpandable: (log) => log.changes.length > 0,
              expandedRowRender: (log) => (
                <div className="audit-changes">
                  <ChangesTable changes={log.changes} />
                </div>
              ),
              columnTitle: <span className="audit-sr">Changes</span>,
            }}
            onChange={(pagination, _filters, _sorter, extra) => {
              if (extra.action === "paginate") {
                setParams(
                  auditSearch({ ...search, page: pagination.current ?? 1 }),
                );
              }
            }}
            pagination={{
              current: search.page,
              pageSize: PAGE_SIZE,
              total,
              showSizeChanger: false,
              hideOnSinglePage: true,
              showTotal: (count, [from, to]) => `${from}–${to} of ${count}`,
            }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    filtered
                      ? "No entries match these filters"
                      : "No entries yet"
                  }
                />
              ),
            }}
          />
        )}
      </ListPanel>
    </div>
  );
};

export default AuditPage;
