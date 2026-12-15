import type { CalendarDate } from "../interface/period.ts";
import type {
  BranchFigure,
  ReportKind,
  ReportParams,
  ReportScope,
} from "../interface/report.ts";
import type { VoucherType } from "../interface/voucher.ts";
import { isCalendarDate } from "./calendarDate.ts";

// kept in the address so a report can be bookmarked or shared

export interface ReportSearch {
  from: CalendarDate | null;
  to: CalendarDate | null;
  asOf: CalendarDate | null;
  scope: ReportScope;
  partyType: "customer" | "supplier";
  types: VoucherType[];
  page: number;
}

// the server's defaults: today, this branch, customers
export const EMPTY_REPORT_SEARCH: ReportSearch = {
  from: null,
  to: null,
  asOf: null,
  scope: "branch",
  partyType: "customer",
  types: [],
  page: 1,
};

const TYPES: VoucherType[] = ["SI", "PI", "RV", "PV", "JV", "CN", "DN"];

const date = (value: string | null) => (isCalendarDate(value) ? value : null);

// anything the server would refuse is dropped
export const readReportSearch = (params: URLSearchParams): ReportSearch => {
  const from = date(params.get("from"));
  const to = date(params.get("to"));
  const page = Number(params.get("page"));
  return {
    from,
    to: to && (!from || to >= from) ? to : null,
    asOf: date(params.get("asOf")),
    scope: params.get("scope") === "company" ? "company" : "branch",
    partyType: params.get("party") === "supplier" ? "supplier" : "customer",
    types: [...new Set((params.get("type") ?? "").split(","))].filter(
      (part): part is VoucherType => TYPES.includes(part as VoucherType),
    ),
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
};

// leaves out whatever is at its default
export const reportSearch = (search: ReportSearch): string => {
  const params = new URLSearchParams();
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
  };
  set("from", search.from);
  set("to", search.to);
  set("asOf", search.asOf);
  if (search.scope !== "branch") set("scope", search.scope);
  if (search.partyType !== "customer") set("party", search.partyType);
  set("type", search.types.join(","));
  if (search.page > 1) set("page", String(search.page));
  return params.toString();
};

// only the choices that report takes
export const toReportParams = (
  kind: ReportKind,
  search: ReportSearch,
  limit?: number,
): ReportParams => {
  const period = {
    ...(search.from && { from: search.from }),
    ...(search.to && { to: search.to }),
  };
  const asOf = search.asOf ? { asOf: search.asOf } : {};
  const params: ReportParams =
    search.scope === "company" ? { scope: "company" } : {};
  switch (kind) {
    case "balance-sheet":
      return { ...params, ...asOf };
    case "party-ageing":
      return { ...params, ...asOf, partyType: search.partyType };
    case "day-book":
      return {
        ...params,
        ...period,
        ...(search.types.length > 0 && { type: search.types.join(",") }),
        page: search.page,
        ...(limit !== undefined && { limit }),
      };
    default:
      return { ...params, ...period };
  }
};

// "0.00" when the branch has none
export const branchAmount = (
  byBranch: BranchFigure[] | undefined,
  branchId: string,
): string =>
  byBranch?.find((figure) => figure.branchId === branchId)?.amount ?? "0.00";
