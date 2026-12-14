import {
  CalendarOutlined,
  LockOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Tooltip, Typography } from "antd";
import { useMemo, type FC } from "react";
import { Link } from "react-router";
import {
  useFinancialYearsQuery,
  useLockDateQuery,
} from "../../hooks/api/usePeriodApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { PATHS } from "../../routes/paths.ts";
import {
  formatCalendarDate,
  formatCalendarRange,
} from "../../utils/calendarDate.ts";
import { getYearStatus } from "../../utils/financialYears.ts";

/**
 * The active branch's company's current financial year, in the header, with a lock
 * when there's a lock date. Links to the financial years page.
 */
const FinancialYearChip: FC = () => {
  const can = usePermission();
  const allowed = can("period.view");
  const years = useFinancialYearsQuery(allowed);
  const lock = useLockDateQuery(allowed);

  const current = useMemo(
    () => years.data?.find((year) => year.isCurrent) ?? null,
    [years.data],
  );

  if (!allowed || !years.data || lock.isPending) return null;

  const lockDate = lock.data ?? null;
  const status = current ? getYearStatus(current, lockDate) : null;
  const warn = !current || current.isClosed;

  const tooltip = (
    <div className="fy-chip-tooltip">
      <div>
        {current
          ? `${current.name}: ${formatCalendarRange(current.startDate, current.endDate)} · ${status?.label}`
          : "No financial year covers today, so vouchers dated today can't be posted."}
      </div>
      {lockDate && <div>Books locked up to {formatCalendarDate(lockDate)}</div>}
    </div>
  );

  return (
    <Tooltip title={tooltip} placement="bottom">
      <Link
        to={PATHS.financialYears}
        className={`fy-chip${warn ? " fy-chip-warning" : ""}`}
        aria-label={
          current
            ? `Financial year ${current.name}`
            : "No current financial year"
        }
      >
        {warn ? <WarningOutlined /> : <CalendarOutlined />}
        <Typography.Text className="fy-chip-text">
          {current ? current.name : "No open year"}
        </Typography.Text>
        {lockDate && <LockOutlined className="fy-chip-lock" />}
      </Link>
    </Tooltip>
  );
};

export default FinancialYearChip;
