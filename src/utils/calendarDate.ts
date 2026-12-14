import dayjs, { type Dayjs } from "dayjs";
import type { CalendarDate } from "../interface/period.ts";

// Calendar dates travel as "YYYY-MM-DD". Date objects only appear at the edges
// (pickers, display), always read as UTC midnight so no time zone shifts a day.

const DAY_MS = 86_400_000;
const FORMAT = "YYYY-MM-DD";

const displayFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeZone: "UTC",
});

const utc = (date: CalendarDate) => new Date(`${date}T00:00:00Z`);

/** A real "YYYY-MM-DD" day: 2026-02-30 isn't one. */
export const isCalendarDate = (
  value: string | null | undefined,
): value is CalendarDate => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** Today on the server's calendar (UTC), which decides "in the future". */
export const todayUtc = (): CalendarDate =>
  new Date().toISOString().slice(0, 10);

/** For antd date pickers, which work in Dayjs (local midnight of that day). */
export const toDayjs = (date: CalendarDate): Dayjs => dayjs(date);

export const fromDayjs = (value: Dayjs): CalendarDate => value.format(FORMAT);

/** "31 Mar 2026" in the browser's locale. */
export const formatCalendarDate = (
  date: CalendarDate | null | undefined,
): string => (date ? displayFormat.format(utc(date)) : "—");

/** "1 Jan – 31 Dec 2026" in the browser's locale. */
export const formatCalendarRange = (
  start: CalendarDate,
  end: CalendarDate,
): string => displayFormat.formatRange(utc(start), utc(end));

/** Whole days from `from` to `to`: 1 Jan → 2 Jan is 1. */
export const daysBetween = (from: CalendarDate, to: CalendarDate): number =>
  Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS);

export const addDays = (date: CalendarDate, days: number): CalendarDate =>
  new Date(utc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** The same day a year later, minus one: 1 Apr 2026 → 31 Mar 2027. */
export const oneYearFrom = (start: CalendarDate): CalendarDate => {
  const date = utc(start);
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  return addDays(date.toISOString().slice(0, 10), -1);
};
