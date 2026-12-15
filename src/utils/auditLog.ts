import type {
  AuditAction,
  AuditChange,
  AuditLogFilters,
  AuditLogListParams,
} from "../interface/audit.ts";
import type { CalendarDate } from "../interface/period.ts";
import type { VoucherType } from "../interface/voucher.ts";
import { formatCalendarDate, isCalendarDate } from "./calendarDate.ts";
import { formatAmount } from "./money.ts";

// Audit entries as people read them: field names instead of paths, amounts and
// dates formatted, changes grouped by line. Plus the audit report's filters in the
// address. Pure: no React.

const FIELD_LABELS: Record<string, string> = {
  number: "Number",
  type: "Type",
  status: "Status",
  date: "Date",
  party: "Party",
  cashBankAccount: "Cash / bank account",
  reference: "Reference",
  narration: "Narration",
  cancelReason: "Cancellation reason",
  currency: "Currency",
  exchangeRate: "Exchange rate",
  baseTotal: "Total in base currency",
  // Totals
  net: "Net",
  vat: "VAT",
  roundOff: "Round off",
  // Lines, entries and invoice links
  item: "Item",
  description: "Description",
  qty: "Qty",
  rate: "Rate",
  discountPercent: "Discount",
  tax: "Tax",
  account: "Account",
  debit: "Debit",
  credit: "Credit",
  invoice: "Invoice",
  amount: "Amount",
};

const ROWS: Record<string, string> = {
  lines: "Line",
  entries: "Entry",
  allocations: "Invoice link",
};

const AMOUNT_FIELDS = new Set([
  "rate",
  "total",
  "net",
  "vat",
  "roundOff",
  "debit",
  "credit",
  "amount",
  "baseTotal",
]);

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  posted: "Posted",
  cancelled: "Cancelled",
};

const lastPart = (path: string) => path.slice(path.lastIndexOf(".") + 1);

/** "lines.0.qty" → "Qty", "totals.total" → "Total", "reference" → "Reference". */
export const changeLabel = (path: string): string => {
  const parts = path.split(".");
  if (parts[0] === "totals" && parts.length === 2) {
    return parts[1] === "total" ? "Total" : (FIELD_LABELS[parts[1]] ?? path);
  }
  if (ROWS[parts[0]] && parts.length === 3) {
    if (parts[0] === "lines" && parts[2] === "total") return "Line total";
    return FIELD_LABELS[parts[2]] ?? path;
  }
  return parts.length === 1 ? (FIELD_LABELS[path] ?? path) : path;
};

/** A value from a snapshot, as text: amounts grouped, dates spelled, blanks as "—". */
export const formatChangeValue = (path: string, value: unknown): string => {
  if (value === null || value === undefined || value === "") return "—";
  const field = lastPart(path);
  const text = String(value);
  if (AMOUNT_FIELDS.has(field)) return formatAmount(text);
  if (path === "date" && isCalendarDate(text)) return formatCalendarDate(text);
  if (path === "status") return STATUS_LABELS[text] ?? text;
  if (field === "discountPercent") return `${text}%`;
  return text;
};

export interface ChangeRow {
  path: string;
  label: string;
  from: string;
  to: string;
}

export interface ChangeGroup {
  key: string;
  /** "Line 2", "Totals"; null for the voucher's own fields. */
  title: string | null;
  /** A whole line added or removed, or fields changed. */
  kind: "changed" | "added" | "removed";
  rows: ChangeRow[];
}

const ROW_ORDER = ["lines", "entries", "allocations"];

/** Changes grouped as the voucher reads: its fields, each line, then totals. */
export const groupChanges = (changes: AuditChange[]): ChangeGroup[] => {
  const groups = new Map<string, { sort: number[]; group: ChangeGroup }>();
  for (const change of changes) {
    const parts = change.path.split(".");
    let key = "voucher";
    let title: string | null = null;
    let sort = [0, 0];
    if (ROWS[parts[0]] && parts.length === 3 && /^\d+$/.test(parts[1])) {
      const index = Number(parts[1]);
      key = `${parts[0]}.${index}`;
      title = `${ROWS[parts[0]]} ${index + 1}`;
      sort = [1 + ROW_ORDER.indexOf(parts[0]), index];
    } else if (parts[0] === "totals") {
      key = "totals";
      title = "Totals";
      sort = [9, 0];
    }
    const entry = groups.get(key) ?? {
      sort,
      group: { key, title, kind: "changed" as const, rows: [] },
    };
    entry.group.rows.push({
      path: change.path,
      label: changeLabel(change.path),
      from: formatChangeValue(change.path, change.from),
      to: formatChangeValue(change.path, change.to),
    });
    groups.set(key, entry);
  }

  const isNull = (value: unknown) => value === null || value === undefined;
  return [...groups.values()]
    .sort((a, b) => a.sort[0] - b.sort[0] || a.sort[1] - b.sort[1])
    .map(({ group }) => {
      if (group.title && group.key !== "totals") {
        const own = changes.filter((c) => c.path.startsWith(`${group.key}.`));
        if (own.every((c) => isNull(c.from) && !isNull(c.to))) {
          return { ...group, kind: "added" as const };
        }
        if (own.every((c) => !isNull(c.from) && isNull(c.to))) {
          return { ...group, kind: "removed" as const };
        }
      }
      return group;
    });
};

const VOUCHER_LABEL =
  /^(?:[A-Z0-9]+-(SI|PI|RV|PV|JV|CN|DN)-\d{4}-\d+|Draft (SI|PI|RV|PV|JV|CN|DN))$/;

/** An entry's voucher label ("DXB-SI-2026-00001", "Draft SI") → its type. */
export const voucherTypeOfLabel = (label: string): VoucherType | null => {
  const match = VOUCHER_LABEL.exec(label);
  return match ? ((match[1] ?? match[2]) as VoucherType) : null;
};

// ---- The audit report's filters in the address ----

export const AUDIT_ACTIONS: AuditAction[] = [
  "voucher.create",
  "voucher.update",
  "voucher.post",
  "voucher.cancel",
  "voucher.delete",
  "auth.login",
  "auth.login_failed",
  "auth.logout",
];

export interface AuditSearch {
  search: string;
  actions: AuditAction[];
  userId: string | null;
  branchId: string | null;
  dateFrom: CalendarDate | null;
  dateTo: CalendarDate | null;
  page: number;
}

export const EMPTY_AUDIT_SEARCH: AuditSearch = {
  search: "",
  actions: [],
  userId: null,
  branchId: null,
  dateFrom: null,
  dateTo: null,
  page: 1,
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const objectId = (value: string | null) =>
  value && OBJECT_ID.test(value) ? value : null;

/** What the address asks for; anything the server would refuse is dropped. */
export const readAuditSearch = (params: URLSearchParams): AuditSearch => {
  const from = params.get("from");
  const to = params.get("to");
  const dateFrom = isCalendarDate(from) ? from : null;
  const page = Number(params.get("page"));
  return {
    search: params.get("q") ?? "",
    actions: [...new Set((params.get("action") ?? "").split(","))].filter(
      (part): part is AuditAction =>
        AUDIT_ACTIONS.includes(part as AuditAction),
    ),
    userId: objectId(params.get("user")),
    branchId: objectId(params.get("branch")),
    dateFrom,
    dateTo: isCalendarDate(to) && (!dateFrom || to >= dateFrom) ? to : null,
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
};

/** The address for a set of filters; leaves out whatever is at its default. */
export const auditSearch = (search: AuditSearch): string => {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
  };
  set("q", search.search);
  set("action", search.actions.join(","));
  set("user", search.userId);
  set("branch", search.branchId);
  set("from", search.dateFrom);
  set("to", search.dateTo);
  if (search.page > 1) set("page", String(search.page));
  return params.toString();
};

/** The filters as the API takes them: the export's query. */
export const toAuditFilters = (search: AuditSearch): AuditLogFilters => {
  const text = search.search.trim();
  return {
    ...(text && { search: text }),
    ...(search.actions.length > 0 && { action: search.actions.join(",") }),
    ...(search.userId && { userId: search.userId }),
    ...(search.branchId && { branchId: search.branchId }),
    ...(search.dateFrom && { dateFrom: search.dateFrom }),
    ...(search.dateTo && { dateTo: search.dateTo }),
  };
};

/** The report's API query: the filters and the page. */
export const toAuditParams = (
  search: AuditSearch,
  limit: number,
): AuditLogListParams => ({
  page: search.page,
  limit,
  ...toAuditFilters(search),
});
