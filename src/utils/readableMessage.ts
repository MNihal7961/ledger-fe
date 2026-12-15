import { formatCalendarDate } from "./calendarDate.ts";
import { formatAmount } from "./money.ts";

// server messages carry raw values ("66358.51", "2026-12-01"); only exact 2-decimal amounts
// count as money, so quantities, percentages, codes and versions are left alone
const CALENDAR_DATE = /\b\d{4}-\d{2}-\d{2}\b/g;
const AMOUNT = /(?<![\w.,-])-?\d+\.\d{2}(?![\d%]|\.\d)/g;

export const readableMessage = (message: string): string =>
  message
    .replace(CALENDAR_DATE, (date) => formatCalendarDate(date))
    .replace(AMOUNT, (amount) => formatAmount(amount));
