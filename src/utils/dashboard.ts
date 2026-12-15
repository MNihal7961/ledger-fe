import type {
  AgeingBucket,
  AgeingFigures,
  DashboardMonth,
} from "../interface/report.ts";
import { toSignedMinor } from "./voucherMath.ts";

// Shapes the dashboard's figures for charts and tiles. Pure: no React. Amounts reach
// the charts as numbers only to size bars and lines; every figure shown as text is
// formatted from the API's string.

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-03" → "Mar" (short) or "March 2026" (long). */
export const monthLabel = (key: string, style: "short" | "long"): string => {
  const match = /^(\d{4})-(\d{2})$/.exec(key);
  const index = match ? Number(match[2]) - 1 : -1;
  if (!match || index < 0 || index > 11) return key;
  return style === "short"
    ? (SHORT_MONTHS[index] ?? key)
    : `${LONG_MONTHS[index]} ${match[1]}`;
};

type MonthField = Exclude<keyof DashboardMonth, "month">;

const FIELDS: MonthField[] = [
  "income",
  "expenses",
  "netProfit",
  "cashIn",
  "cashOut",
  "cashBalance",
];

export type ChartMonth = Record<MonthField, number> & {
  key: string;
  label: string;
  fullLabel: string;
  raw: DashboardMonth;
};

export const monthSeries = (months: DashboardMonth[]): ChartMonth[] =>
  months.map((month) => ({
    key: month.month,
    label: monthLabel(month.month, "short"),
    fullLabel: monthLabel(month.month, "long"),
    raw: month,
    ...(Object.fromEntries(
      FIELDS.map((field) => [field, Number(month[field])]),
    ) as Record<MonthField, number>),
  }));

const minor = (amount: string): bigint => toSignedMinor(amount) ?? 0n;

/** Whether any month has a figure other than zero. */
export const hasActivity = (months: DashboardMonth[]): boolean =>
  months.some((month) => FIELDS.some((field) => minor(month[field]) !== 0n));

const trimZero = (value: number) => String(value).replace(/\.0$/, "");

/** Axis ticks: 950, 1.3K, 12.9K, 4.2M. */
export const compactAmount = (value: number): string => {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (abs < 1000) return `${sign}${Math.round(abs)}`;
  const thousands = Math.round(abs / 100) / 10;
  if (thousands < 1000) return `${sign}${trimZero(thousands)}K`;
  return `${sign}${trimZero(Math.round(abs / 100_000) / 10)}M`;
};

export interface Change {
  current: string;
  previous: string;
  /** Percent, measured against the size of the previous month; null when that was 0. */
  change: number | null;
}

/** The last month against the one before it. */
export const monthOnMonth = (
  months: DashboardMonth[],
  field: MonthField,
): Change => {
  const current = months[months.length - 1]?.[field] ?? "0.00";
  const previous = months[months.length - 2]?.[field] ?? "0.00";
  const base = minor(previous);
  const absBase = base < 0n ? -base : base;
  return {
    current,
    previous,
    change:
      absBase === 0n
        ? null
        : (Number(minor(current) - base) / Number(absBase)) * 100,
  };
};

export type ChangeTone = "good" | "bad" | "flat";

/** Whether a change is good news: more income is, more expenses aren't. */
export const changeTone = (
  change: number | null,
  direction: "up-good" | "up-bad",
): ChangeTone => {
  if (change === null || change === 0) return "flat";
  const up = change > 0;
  return up === (direction === "up-good") ? "good" : "bad";
};

/** "+12.3%", "−5.0%"; "—" when there's nothing to compare with. */
export const formatChange = (change: number | null): string => {
  if (change === null) return "—";
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return "0.0%";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(1)}%`;
};

const BUCKETS: { bucket: AgeingBucket; label: string }[] = [
  { bucket: "0-30", label: "0–30 days" },
  { bucket: "31-60", label: "31–60 days" },
  { bucket: "61-90", label: "61–90 days" },
  { bucket: "90+", label: "Over 90 days" },
];

export interface AgeingSegment {
  bucket: AgeingBucket;
  label: string;
  amount: string;
  /** Whole percent of what is open; the shares add up to 100. */
  share: number;
}

/** The buckets with something open, youngest first. */
export const ageingSegments = (
  buckets: AgeingFigures["buckets"],
): AgeingSegment[] => {
  const open = BUCKETS.map((b) => ({
    ...b,
    amount: buckets[b.bucket],
    value: minor(buckets[b.bucket]),
  })).filter((b) => b.value > 0n);
  const total = open.reduce((sum, b) => sum + b.value, 0n);
  if (total === 0n) return [];

  // Largest remainder, so rounding never makes the shares miss 100.
  const shares = open.map((b) => {
    const scaled = b.value * 100n;
    return { whole: Number(scaled / total), remainder: scaled % total };
  });
  let left = 100 - shares.reduce((sum, s) => sum + s.whole, 0);
  const order = shares
    .map((s, index) => ({ index, remainder: s.remainder }))
    .sort((a, b) =>
      a.remainder === b.remainder
        ? a.index - b.index
        : a.remainder > b.remainder
          ? -1
          : 1,
    );
  for (const { index } of order) {
    if (left <= 0) break;
    const share = shares[index];
    if (share) share.whole += 1;
    left -= 1;
  }

  return open.map((b, index) => ({
    bucket: b.bucket,
    label: b.label,
    amount: b.amount,
    share: shares[index]?.whole ?? 0,
  }));
};
