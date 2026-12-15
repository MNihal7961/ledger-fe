import type { CalendarDate } from "../interface/period.ts";
import type {
  PaymentStatus,
  VoucherListParams,
  VoucherSortField,
  VoucherStatus,
  VoucherType,
} from "../interface/voucher.ts";
import { isCalendarDate } from "./calendarDate.ts";
import { isValidAmount, normalizeAmount } from "./money.ts";
import { toMinor } from "./voucherMath.ts";

// The voucher list's filters, kept in the address so a filtered list can be
// bookmarked and Back returns to it. Pure: no React.

export interface VoucherListSearch {
  search: string;
  types: VoucherType[];
  statuses: VoucherStatus[];
  paymentStatus: PaymentStatus | null;
  partyId: string | null;
  createdBy: string | null;
  dateFrom: CalendarDate | null;
  dateTo: CalendarDate | null;
  amountMin: string | null;
  amountMax: string | null;
  sortBy: VoucherSortField;
  order: "asc" | "desc";
  page: number;
  /** Maker–checker: only drafts the current user may post. */
  awaitingApproval: boolean;
}

export const EMPTY_LIST_SEARCH: VoucherListSearch = {
  search: "",
  types: [],
  statuses: [],
  paymentStatus: null,
  partyId: null,
  createdBy: null,
  dateFrom: null,
  dateTo: null,
  amountMin: null,
  amountMax: null,
  sortBy: "date",
  order: "desc",
  page: 1,
  awaitingApproval: false,
};

const TYPES: VoucherType[] = ["SI", "PI", "RV", "PV", "JV", "CN", "DN"];
const STATUSES: VoucherStatus[] = ["draft", "posted", "cancelled"];
const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "partly_paid", "paid"];
const SORT_FIELDS: VoucherSortField[] = [
  "date",
  "number",
  "total",
  "createdAt",
];

const oneOf = <T extends string>(
  allowed: readonly T[],
  value: string | null,
) => (allowed.includes(value as T) ? (value as T) : null);

const listOf = <T extends string>(
  allowed: readonly T[],
  value: string | null,
) =>
  [...new Set((value ?? "").split(","))].filter((part): part is T =>
    allowed.includes(part as T),
  );

const amount = (value: string | null) =>
  value && isValidAmount(value) ? value : null;

/** What the address asks for; anything the server would refuse is dropped. */
export const readVoucherListSearch = (
  params: URLSearchParams,
): VoucherListSearch => {
  const dateFrom = isCalendarDate(params.get("from"))
    ? params.get("from")
    : null;
  const to = params.get("to");
  const amountMin = amount(params.get("min"));
  const max = amount(params.get("max"));
  const page = Number(params.get("page"));
  return {
    search: params.get("q") ?? "",
    types: listOf(TYPES, params.get("type")),
    statuses: listOf(STATUSES, params.get("status")),
    paymentStatus: oneOf(PAYMENT_STATUSES, params.get("payment")),
    partyId: params.get("party") || null,
    createdBy: params.get("user") || null,
    dateFrom,
    dateTo: isCalendarDate(to) && (!dateFrom || to >= dateFrom) ? to : null,
    amountMin,
    amountMax:
      max &&
      (!amountMin ||
        (toMinor(normalizeAmount(max)) ?? 0n) >=
          (toMinor(normalizeAmount(amountMin)) ?? 0n))
        ? max
        : null,
    sortBy: oneOf(SORT_FIELDS, params.get("sort")) ?? "date",
    order: params.get("order") === "asc" ? "asc" : "desc",
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
    awaitingApproval: params.get("approval") === "1",
  };
};

/** The address for a set of filters; leaves out whatever is at its default. */
export const voucherListSearch = (search: VoucherListSearch): string => {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
  };
  set("q", search.search);
  set("type", search.types.join(","));
  set("status", search.statuses.join(","));
  set("payment", search.paymentStatus);
  set("party", search.partyId);
  set("user", search.createdBy);
  set("from", search.dateFrom);
  set("to", search.dateTo);
  set("min", search.amountMin);
  set("max", search.amountMax);
  if (search.sortBy !== "date") set("sort", search.sortBy);
  if (search.order !== "desc") set("order", search.order);
  if (search.page > 1) set("page", String(search.page));
  if (search.awaitingApproval) set("approval", "1");
  return params.toString();
};

/** The API query. A type's own page lists that type only, whatever the address says. */
export const toListParams = (
  search: VoucherListSearch,
  limit: number,
  fixedType?: VoucherType,
): VoucherListParams => {
  const types = fixedType ? [fixedType] : search.types;
  const text = search.search.trim();
  return {
    page: search.page,
    limit,
    sortBy: search.sortBy,
    order: search.order,
    ...(text && { search: text }),
    ...(types.length > 0 && { type: types.join(",") }),
    ...(search.statuses.length > 0 && { status: search.statuses.join(",") }),
    ...(search.paymentStatus && { paymentStatus: search.paymentStatus }),
    ...(search.partyId && { partyId: search.partyId }),
    ...(search.createdBy && { createdBy: search.createdBy }),
    ...(search.awaitingApproval && { awaitingApproval: true }),
    ...(search.dateFrom && { dateFrom: search.dateFrom }),
    ...(search.dateTo && { dateTo: search.dateTo }),
    ...(search.amountMin && { amountMin: normalizeAmount(search.amountMin) }),
    ...(search.amountMax && { amountMax: normalizeAmount(search.amountMax) }),
  };
};
