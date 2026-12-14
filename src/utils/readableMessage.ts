import { formatCalendarDate } from "./calendarDate.ts";
import { formatAmount } from "./money.ts";

// Server messages carry raw values ("66358.51", "2026-12-01"); show them the way
// the rest of the app does. Only exact 2-decimal amounts count as money, so
// quantities, percentages, codes and version numbers are left alone.
const CALENDAR_DATE = /\b\d{4}-\d{2}-\d{2}\b/g;
const AMOUNT = /(?<![\w.,-])-?\d+\.\d{2}(?![\d%]|\.\d)/g;

export const readableMessage = (message: string): string =>
  message
    .replace(CALENDAR_DATE, (date) => formatCalendarDate(date))
    .replace(AMOUNT, (amount) => formatAmount(amount));
