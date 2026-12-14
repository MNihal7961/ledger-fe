import { Alert, Skeleton } from "antd";
import type { FC } from "react";
import { usePeriodCheckQuery } from "../../hooks/api/usePeriodApi.ts";
import type { CalendarDate, PeriodProblem } from "../../interface/period.ts";
import { formatCalendarDate } from "../../utils/calendarDate.ts";
import { readableMessage } from "../../utils/readableMessage.ts";

const PROBLEM_HINTS: Record<PeriodProblem, string> = {
  PERIOD_LOCKED:
    "Pick a later date, or ask an admin to move the lock date back.",
  NO_FINANCIAL_YEAR:
    "An admin needs to add a financial year that covers this date.",
  FINANCIAL_YEAR_CLOSED:
    "An admin can reopen the year if this voucher belongs in it.",
};

interface PeriodStatusAlertProps {
  date: CalendarDate | null;
  /** Also say so when the date is open; by default only problems show. */
  showWhenOpen?: boolean;
  className?: string;
}

/**
 * Whether a voucher dated `date` can be posted or edited, as the server decides
 * (lock date, financial year, closed year). For voucher forms and the
 * financial years page.
 */
const PeriodStatusAlert: FC<PeriodStatusAlertProps> = ({
  date,
  showWhenOpen = false,
  className,
}) => {
  const check = usePeriodCheckQuery(date);

  if (!date) return null;
  if (check.isPending) {
    return showWhenOpen ? (
      <Skeleton.Input active block size="large" className={className} />
    ) : null;
  }
  if (check.isError) {
    return (
      <Alert
        type="warning"
        showIcon
        className={className}
        title="Couldn't check this date"
        description={check.error.message}
      />
    );
  }

  const { postingAllowed, reason, message, financialYear } = check.data;
  if (postingAllowed) {
    return showWhenOpen ? (
      <Alert
        type="success"
        showIcon
        className={className}
        title={`${formatCalendarDate(date)} is open for posting`}
        description={financialYear ? `In ${financialYear.name}.` : undefined}
      />
    ) : null;
  }

  return (
    <Alert
      type="error"
      showIcon
      className={className}
      title={
        (message && readableMessage(message)) ??
        "Vouchers can't be posted on this date"
      }
      description={reason ? PROBLEM_HINTS[reason] : undefined}
    />
  );
};

export default PeriodStatusAlert;
