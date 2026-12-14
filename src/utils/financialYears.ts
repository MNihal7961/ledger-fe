import type { CalendarDate, FinancialYear } from "../interface/period.ts";
import {
  addDays,
  formatCalendarDate,
  oneYearFrom,
  todayUtc,
} from "./calendarDate.ts";

export interface YearStatus {
  label: string;
  color: "success" | "warning" | "error" | "default";
  /** One line on what can be posted in it. */
  detail: string;
}

/**
 * What a year allows, from its closed flag and the company's lock date: the same
 * rules the server checks (dated on or before the lock date = locked).
 */
export const getYearStatus = (
  year: FinancialYear,
  lockDate: CalendarDate | null,
): YearStatus => {
  if (year.isClosed) {
    return {
      label: "Closed",
      color: "default",
      detail: "Closed: nothing can be posted or edited in it.",
    };
  }
  if (lockDate && lockDate >= year.endDate) {
    return {
      label: "Locked",
      color: "error",
      detail: "Every date is on or before the lock date.",
    };
  }
  if (lockDate && lockDate >= year.startDate) {
    return {
      label: "Partly locked",
      color: "warning",
      detail: `Open for dates after ${formatCalendarDate(lockDate)}.`,
    };
  }
  return { label: "Open", color: "success", detail: "Open for posting." };
};

/** "2026" for a calendar year, "2026-27" for one that spans two. */
export const suggestYearCode = (
  start: CalendarDate,
  end: CalendarDate,
): string => {
  const [startYear, endYear] = [start.slice(0, 4), end.slice(0, 4)];
  return startYear === endYear ? startYear : `${startYear}-${endYear.slice(2)}`;
};

/** The year after the latest one, or this calendar year if there are none. */
export const suggestNextYear = (years: FinancialYear[]) => {
  const latestEnd = years.reduce<CalendarDate | null>(
    (latest, year) =>
      !latest || year.endDate > latest ? year.endDate : latest,
    null,
  );
  const startDate = latestEnd
    ? addDays(latestEnd, 1)
    : `${todayUtc().slice(0, 4)}-01-01`;
  const endDate = oneYearFrom(startDate);
  return { code: suggestYearCode(startDate, endDate), startDate, endDate };
};
