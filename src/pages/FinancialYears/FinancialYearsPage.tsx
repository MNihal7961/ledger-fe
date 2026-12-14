import {
  CalendarOutlined,
  EditOutlined,
  FieldTimeOutlined,
  LockOutlined,
  PlusOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import {
  Button,
  DatePicker,
  Empty,
  Result,
  Skeleton,
  Table,
  Tag,
  Tooltip,
  Typography,
  type TableColumnsType,
} from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { useMemo, useState, type FC, type ReactNode } from "react";
import CodeTag from "../../components/common/CodeTag.tsx";
import ListPanel from "../../components/common/ListPanel.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import PeriodStatusAlert from "../../components/period/PeriodStatusAlert.tsx";
import {
  useFinancialYearsQuery,
  useLockDateQuery,
  useUpdateFinancialYearMutation,
} from "../../hooks/api/usePeriodApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import { usePermission } from "../../hooks/usePermission.ts";
import type { CalendarDate, FinancialYear } from "../../interface/period.ts";
import {
  daysBetween,
  formatCalendarDate,
  formatCalendarRange,
  fromDayjs,
  todayUtc,
} from "../../utils/calendarDate.ts";
import { getYearStatus } from "../../utils/financialYears.ts";
import FinancialYearFormModal from "./FinancialYearFormModal.tsx";
import LockDateModal from "./LockDateModal.tsx";
import "../../components/common/RowActions.scss";
import "./FinancialYears.scss";

const monthsIn = (year: FinancialYear) =>
  Math.round((daysBetween(year.startDate, year.endDate) + 1) / 30.44);

/** A titled tile in the overview row. */
const OverviewTile: FC<{
  icon: ReactNode;
  label: string;
  children: ReactNode;
}> = ({ icon, label, children }) => (
  <section className="period-tile">
    <div className="period-tile-head">
      <div className="period-tile-icon" aria-hidden="true">
        {icon}
      </div>
      <Typography.Text type="secondary" className="period-tile-label">
        {label}
      </Typography.Text>
    </div>
    {children}
  </section>
);

/** How far through the year today is. */
const YearProgress: FC<{ year: FinancialYear; today: CalendarDate }> = ({
  year,
  today,
}) => {
  const total = daysBetween(year.startDate, year.endDate) + 1;
  const day = Math.min(total, daysBetween(year.startDate, today) + 1);
  const left = total - day;
  return (
    <div className="period-progress">
      <div
        className="period-progress-meter"
        role="progressbar"
        aria-label="Through the financial year"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={day}
      >
        <div
          className="period-progress-fill"
          style={{ width: `${(day / total) * 100}%` }}
        />
      </div>
      <Typography.Text type="secondary" className="period-progress-text">
        Day {day} of {total} ·{" "}
        {left === 0 ? "last day" : `${left} day${left === 1 ? "" : "s"} left`}
      </Typography.Text>
    </div>
  );
};

/**
 * The company's financial years and its lock date: together they decide which
 * voucher dates can be posted, edited or cancelled.
 */
const FinancialYearsPage: FC = () => {
  const years = useFinancialYearsQuery();
  const lock = useLockDateQuery();
  const update = useUpdateFinancialYearMutation();
  const confirm = useConfirmDialog();
  const can = usePermission();
  const canManage = can("period.manage");

  const [formTarget, setFormTarget] = useState<FinancialYear | "new" | null>(
    null,
  );
  const [lockOpen, setLockOpen] = useState(false);
  const [checkDay, setCheckDay] = useState<Dayjs>(() => dayjs());

  const today = todayUtc();
  const lockDate = lock.data ?? null;
  const current = useMemo(
    () => years.data?.find((year) => year.isCurrent) ?? null,
    [years.data],
  );

  const confirmClosedToggle = (year: FinancialYear) => {
    const range = formatCalendarRange(year.startDate, year.endDate);
    const closing = !year.isClosed;
    confirm({
      title: closing ? `Close ${year.name}?` : `Reopen ${year.name}?`,
      content: closing
        ? `Vouchers dated ${range} can't be posted, edited or cancelled until it's reopened.`
        : `Vouchers dated ${range} can be posted and edited again, except on or before the lock date.`,
      icon: closing ? <LockOutlined /> : <UnlockOutlined />,
      tone: closing ? "warning" : "primary",
      okText: closing ? "Close year" : "Reopen year",
      onOk: () =>
        update
          .mutateAsync({
            id: year.id,
            input: { isClosed: closing },
            successMessage: `${year.name} ${closing ? "closed" : "reopened"}`,
          })
          .catch(() => undefined),
    });
  };

  const columns: TableColumnsType<FinancialYear> = [
    {
      title: "Code",
      dataIndex: "code",
      width: 110,
      responsive: ["sm"],
      render: (code: string) => <CodeTag code={code} />,
    },
    {
      title: "Year",
      key: "name",
      render: (_, year) => (
        <div className="list-cell-main">
          <Typography.Text type="secondary" className="list-cell-code">
            {year.code}
          </Typography.Text>
          <div className="list-cell-title">
            <Typography.Text strong>{year.name}</Typography.Text>
            {year.isCurrent && (
              <Tag color="blue" variant="filled">
                Current
              </Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Period",
      key: "period",
      responsive: ["md"],
      render: (_, year) => (
        <div className="list-cell-main">
          <Typography.Text>
            {formatCalendarRange(year.startDate, year.endDate)}
          </Typography.Text>
          <Typography.Text type="secondary" className="list-cell-sub">
            {monthsIn(year)} months
          </Typography.Text>
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      render: (_, year) => {
        const status = getYearStatus(year, lockDate);
        return (
          <Tooltip title={status.detail}>
            <Tag color={status.color} className="financial-years-status">
              {status.label}
            </Tag>
          </Tooltip>
        );
      },
    },
    ...(canManage
      ? [
          {
            title: (
              <Typography.Text className="sr-only">Actions</Typography.Text>
            ),
            key: "actions",
            align: "right" as const,
            render: (_: unknown, year: FinancialYear) => (
              <div className="row-actions">
                <Tooltip title="Rename">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => setFormTarget(year)}
                    aria-label={`Rename ${year.name}`}
                  />
                </Tooltip>
                <Tooltip title={year.isClosed ? "Reopen" : "Close"}>
                  <Button
                    type="text"
                    size="small"
                    icon={year.isClosed ? <UnlockOutlined /> : <LockOutlined />}
                    onClick={() => confirmClosedToggle(year)}
                    aria-label={`${year.isClosed ? "Reopen" : "Close"} ${year.name}`}
                  />
                </Tooltip>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="financial-years-page">
      <PageHeader
        eyebrow="Administration"
        title="Financial years"
        description="Vouchers can be posted only in an open financial year, and only after the lock date."
        actions={
          canManage && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setFormTarget("new")}
            >
              New financial year
            </Button>
          )
        }
      />

      <div className="financial-years-overview">
        <OverviewTile
          icon={<CalendarOutlined />}
          label="Current financial year"
        >
          {years.isPending ? (
            <Skeleton active paragraph={{ rows: 2 }} title={false} />
          ) : current ? (
            <>
              <div className="period-tile-value">
                <Typography.Title level={4} className="period-tile-title">
                  {current.name}
                </Typography.Title>
                <Tag color={getYearStatus(current, lockDate).color}>
                  {getYearStatus(current, lockDate).label}
                </Tag>
              </div>
              <Typography.Text type="secondary">
                {formatCalendarRange(current.startDate, current.endDate)}
              </Typography.Text>
              <YearProgress year={current} today={today} />
            </>
          ) : (
            <>
              <Typography.Title
                level={4}
                className="period-tile-title period-tile-warning"
              >
                No year covers today
              </Typography.Title>
              <Typography.Text type="secondary">
                Vouchers dated today can't be posted until a financial year
                covers it.
              </Typography.Text>
              {canManage && (
                <Button
                  className="period-tile-action"
                  onClick={() => setFormTarget("new")}
                >
                  Add financial year
                </Button>
              )}
            </>
          )}
        </OverviewTile>

        <OverviewTile icon={<LockOutlined />} label="Lock date">
          {lock.isPending ? (
            <Skeleton active paragraph={{ rows: 2 }} title={false} />
          ) : (
            <>
              <Typography.Title level={4} className="period-tile-title">
                {lockDate ? formatCalendarDate(lockDate) : "Not set"}
              </Typography.Title>
              <Typography.Text type="secondary">
                {lockDate
                  ? "Vouchers dated on or before it can't be posted, edited or cancelled."
                  : "Every date in an open financial year can be posted."}
              </Typography.Text>
              {canManage && (
                <Button
                  className="period-tile-action"
                  icon={<LockOutlined />}
                  onClick={() => setLockOpen(true)}
                >
                  {lockDate ? "Change lock date" : "Set lock date"}
                </Button>
              )}
            </>
          )}
        </OverviewTile>

        <OverviewTile icon={<FieldTimeOutlined />} label="Check a date">
          <Typography.Text type="secondary">
            Can a voucher dated this day be posted?
          </Typography.Text>
          <DatePicker
            value={checkDay}
            onChange={(day) => day && setCheckDay(day)}
            allowClear={false}
            className="financial-years-picker"
            aria-label="Date to check"
          />
          <PeriodStatusAlert date={fromDayjs(checkDay)} showWhenOpen />
        </OverviewTile>
      </div>

      <ListPanel title="All financial years" count={years.data?.length}>
        {years.isError ? (
          <Result
            status="error"
            title="Couldn't load financial years"
            subTitle={years.error.message}
            extra={<Button onClick={() => years.refetch()}>Try again</Button>}
          />
        ) : (
          <Table<FinancialYear>
            rowKey="id"
            columns={columns}
            dataSource={years.data}
            loading={years.isPending}
            pagination={false}
            scroll={{ x: "max-content" }}
            rowClassName={(year) => (year.isClosed ? "list-row-inactive" : "")}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No financial years yet"
                />
              ),
            }}
          />
        )}
      </ListPanel>

      <FinancialYearFormModal
        open={formTarget !== null}
        year={formTarget === "new" ? null : formTarget}
        years={years.data ?? []}
        onClose={() => setFormTarget(null)}
      />
      <LockDateModal
        open={lockOpen}
        lockDate={lockDate}
        onClose={() => setLockOpen(false)}
      />
    </div>
  );
};

export default FinancialYearsPage;
