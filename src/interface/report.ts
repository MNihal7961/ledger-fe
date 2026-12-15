import type { Balance } from "./ledger.ts";
import type { AccountGroup } from "./master.ts";
import type { CalendarDate } from "./period.ts";
import type { Pagination } from "./user.ts";
import type { LedgerRow, VoucherType } from "./voucher.ts";

export type ReportKind =
  | "trial-balance"
  | "day-book"
  | "profit-and-loss"
  | "balance-sheet"
  | "party-ageing"
  | "vat"
  | "dashboard";

/** One branch ("branch") or every branch of its company ("company", Admin). */
export type ReportScope = "branch" | "company";

export interface ReportParams {
  scope?: ReportScope;
  from?: CalendarDate;
  to?: CalendarDate;
  asOf?: CalendarDate;
  partyType?: "customer" | "supplier";
  /** Comma-separated voucher types (Day Book). */
  type?: string;
  page?: number;
  limit?: number;
}

/** One branch's share of a figure, in the all-branches view. */
export interface BranchFigure<T = string> {
  branchId: string;
  branchCode: string;
  amount: T;
}

interface ReportBase {
  scope: ReportScope;
  branches: { id: string; code: string; name: string }[];
}

export interface ReportAccount {
  id: string;
  code: string;
  name: string;
  group: AccountGroup;
}

export interface TrialBalanceRow {
  account: ReportAccount;
  opening: Balance;
  debit: string;
  credit: string;
  closingDebit: string;
  closingCredit: string;
  byBranch?: BranchFigure<Balance>[];
}

export interface TrialBalance extends ReportBase {
  report: "trial-balance";
  period: { from: CalendarDate | null; to: CalendarDate };
  rows: TrialBalanceRow[];
  totals: {
    openingDebit: string;
    openingCredit: string;
    debit: string;
    credit: string;
    closingDebit: string;
    closingCredit: string;
    balanced: boolean;
    byBranch?: BranchFigure<Balance>[];
  };
}

/** A line of a statement. No account: a calculated line (profit for the year). */
export interface StatementRow {
  account: ReportAccount | null;
  label: string;
  amount: string;
  byBranch?: BranchFigure[];
}

export interface StatementSection {
  rows: StatementRow[];
  total: string;
  byBranch?: BranchFigure[];
}

export interface ProfitAndLoss extends ReportBase {
  report: "profit-and-loss";
  period: { from: CalendarDate; to: CalendarDate };
  income: StatementSection;
  expenses: StatementSection;
  netProfit: {
    amount: string;
    result: "profit" | "loss";
    byBranch?: BranchFigure[];
  };
}

export interface BalanceSheet extends ReportBase {
  report: "balance-sheet";
  asOf: CalendarDate;
  assets: StatementSection;
  liabilities: StatementSection;
  equity: StatementSection;
  totals: {
    assets: string;
    liabilitiesAndEquity: string;
    difference: string;
    balanced: boolean;
  };
}

export interface DayBookVoucher {
  voucherId: string;
  /** The opposite rows a cancellation added. */
  isReversal: boolean;
  date: CalendarDate;
  number: string;
  type: VoucherType;
  typeName: string;
  branch: { id: string; code: string };
  party: { id: string; code: string; name: string } | null;
  narration: string;
  debit: string;
  credit: string;
  rows: Pick<LedgerRow, "account" | "party" | "debit" | "credit">[];
}

export interface DayBook extends ReportBase {
  report: "day-book";
  period: { from: CalendarDate; to: CalendarDate };
  vouchers: DayBookVoucher[];
  totals: { debit: string; credit: string; balanced: boolean };
  pagination: Pagination;
}

export type AgeingBucket = "0-30" | "31-60" | "61-90" | "90+";

export interface AgeingFigures {
  buckets: Record<AgeingBucket, string>;
  /** Credits with nothing left to settle (advances): reduce the balance. */
  unapplied: string;
  balance: string;
}

export interface PartyAgeing extends ReportBase {
  report: "party-ageing";
  partyType: "customer" | "supplier";
  asOf: CalendarDate;
  buckets: AgeingBucket[];
  parties: ({
    party: { id: string; code: string; name: string };
  } & AgeingFigures)[];
  totals: AgeingFigures;
}

export interface VatReport extends ReportBase {
  report: "vat";
  period: { from: CalendarDate; to: CalendarDate };
  byRate: {
    taxCode: string;
    rate: number;
    sales: { net: string; vat: string };
    purchases: { net: string; vat: string };
  }[];
  totals: {
    salesNet: string;
    outputVat: string;
    purchasesNet: string;
    inputVat: string;
  };
  ledger: {
    outputVat: string;
    inputVat: string;
    netPayable: string;
    result: "payable" | "refundable";
  };
  /** Ledger − documents: non-zero only when a journal posted to a VAT account. */
  adjustments: { outputVat: string; inputVat: string };
}

/** One month of the dashboard's trend; net figures keep their sign. */
export interface DashboardMonth {
  /** "2026-03" */
  month: string;
  income: string;
  expenses: string;
  netProfit: string;
  cashIn: string;
  cashOut: string;
  /** Cash and bank at the month's end. */
  cashBalance: string;
}

export interface Dashboard extends ReportBase {
  report: "dashboard";
  asOf: CalendarDate;
  currency: string;
  financialYear: { code: string | null; from: CalendarDate };
  summary: {
    /** Financial year to asOf. */
    income: string;
    expenses: string;
    netProfit: string;
    /** At asOf; negative receivables or payables are advances. */
    cashAndBank: string;
    receivables: string;
    payables: string;
  };
  /** The 12 months ending with asOf's month, oldest first. */
  months: DashboardMonth[];
  receivablesAgeing: AgeingFigures;
  payablesAgeing: AgeingFigures;
  /** By amount billed this financial year (invoices − credit notes, incl. VAT). */
  topCustomers: {
    party: { id: string; code: string; name: string };
    amount: string;
  }[];
  /** Vouchers dated this financial year. */
  vouchers: Record<"draft" | "posted" | "cancelled", number>;
}

export interface ReportByKind {
  "trial-balance": TrialBalance;
  "day-book": DayBook;
  "profit-and-loss": ProfitAndLoss;
  "balance-sheet": BalanceSheet;
  "party-ageing": PartyAgeing;
  vat: VatReport;
  dashboard: Dashboard;
}
