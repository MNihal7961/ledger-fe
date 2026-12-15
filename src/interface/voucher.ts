import type { CalendarDate } from "./period.ts";
import type { Pagination } from "./user.ts";

export type VoucherType = "SI" | "PI" | "RV" | "PV" | "JV" | "CN" | "DN";

/**
 * GET /vouchers/next-number: the number the next saved voucher of this type would
 * get. Only a preview: nothing is used, and someone else may save first.
 */
export interface NextVoucherNumber {
  type: VoucherType;
  typeName: string;
  financialYear: { id: string; code: string };
  nextNumber: string;
  isPreview: true;
}

export interface NextVoucherNumberParams {
  type: VoucherType;
  date: CalendarDate;
}

export type ItemVoucherType = "SI" | "PI" | "CN" | "DN";
export type PaymentVoucherType = "RV" | "PV";
export type VoucherStatus = "draft" | "posted" | "cancelled";
/** Posted sales and purchase invoices only. */
export type PaymentStatus = "unpaid" | "partly_paid" | "paid";

// ---- Request bodies (strict on the server: no number, status or totals) ----

interface VoucherHeaderInput {
  date: CalendarDate;
  reference?: string;
  narration?: string;
  /** Save and post in one step (needs voucher.post); otherwise a draft. */
  post?: boolean;
  /** On edits: the version you loaded. A newer one on the server means someone saved first. */
  version?: number;
}

export interface VoucherLineInput {
  itemId: string;
  description?: string;
  qty: string;
  /** Defaults to the item's price. */
  rate?: string;
  discountPercent?: string;
  /** Defaults to the item's tax. */
  taxId?: string;
}

export interface ItemVoucherInput extends VoucherHeaderInput {
  type: ItemVoucherType;
  partyId: string;
  /** Foreign-currency parties only: base units for 1 foreign unit, e.g. "3.6725". */
  exchangeRate?: string;
  lines: VoucherLineInput[];
  /** Adjustment to the total, −0.99 to 0.99. */
  roundOff?: string;
}

export interface PaymentVoucherInput extends VoucherHeaderInput {
  type: PaymentVoucherType;
  partyId: string;
  cashBankAccountId: string;
  /** In the party's currency. */
  amount: string;
  /** Foreign-currency parties only. */
  exchangeRate?: string;
  /** Which invoices this receipt or payment settles. */
  allocations?: AllocationInput[];
}

export interface AllocationInput {
  invoiceId: string;
  amount: string;
}

export interface JournalEntryInput {
  accountId: string;
  partyId?: string | null;
  description?: string;
  debit?: string;
  credit?: string;
}

export interface JournalVoucherInput extends VoucherHeaderInput {
  type: "JV";
  entries: JournalEntryInput[];
}

export type VoucherInput =
  ItemVoucherInput | PaymentVoucherInput | JournalVoucherInput;

// ---- What the server returns ----

export interface NamedRef {
  id: string;
  code: string;
  name: string;
}

export interface VoucherLine {
  itemId: string;
  itemCode: string;
  itemName: string;
  description: string;
  qty: number;
  rate: string;
  discountPercent: number;
  taxId: string;
  taxCode: string;
  taxRate: number;
  amount: string;
  discount: string;
  net: string;
  vat: string;
  total: string;
  /** net and vat in the base currency (the same as net / vat for a base voucher). */
  baseNet: string;
  baseVat: string;
}

export interface VoucherEntry {
  account: NamedRef | null;
  party: NamedRef | null;
  description: string;
  debit: string;
  credit: string;
}

export interface LedgerRow {
  account: NamedRef | null;
  party: NamedRef | null;
  debit: string;
  credit: string;
  /** Added when the voucher was cancelled. */
  isReversal?: boolean;
  /** A foreign party's row: the same amount in the party's currency. */
  foreign?: ForeignAmount | null;
}

export interface ForeignAmount {
  currency: string;
  debit: string;
  credit: string;
}

export interface UserRef {
  id: string;
  name: string;
}

export interface VoucherAllocation {
  invoiceId: string;
  invoiceNumber: string;
  amount: string;
  /** The invoice's own rate: the link clears the invoice at it. */
  exchangeRate: string;
}

export interface VoucherSettlement {
  paymentStatus: PaymentStatus;
  settled: string;
  outstanding: string;
  payments: {
    id: string;
    number: string;
    date: CalendarDate;
    amount: string;
  }[];
}

export interface VoucherCancellation {
  reason: string;
  by: UserRef | null;
  at: string | null;
}

export interface VoucherTotalsView {
  amount: string;
  discount: string;
  net: string;
  vat: string;
  roundOff: string;
  total: string;
}

export interface Voucher {
  /** Null on a preview. */
  id: string | null;
  /** Null until posted: drafts have no number. */
  number: string | null;
  type: VoucherType;
  typeName: string;
  status: VoucherStatus | "preview";
  date: CalendarDate;
  financialYear: string | null;
  party: NamedRef | null;
  cashBankAccount: NamedRef | null;
  reference: string;
  narration: string;
  lines: VoucherLine[];
  entries: VoucherEntry[];
  /** In the party's currency. */
  totals: VoucherTotalsView;
  /** The party's currency (the base currency for local parties); null on old vouchers. */
  currency: string | null;
  /** "1" for base-currency vouchers. */
  exchangeRate: string;
  /** What the ledger got, in the base currency. */
  baseTotals: VoucherTotalsView;
  /** Receipts and payments: gain (+) or loss (−) against the invoices' rates. */
  exchangeDifference: string;
  allocations: VoucherAllocation[];
  /** Invoices only: how much has been paid, and by which receipts. */
  settlement: VoucherSettlement | null;
  /** The debit and credit rows posting writes (or wrote). */
  ledger: { rows: LedgerRow[]; totalDebit: string; totalCredit: string };
  cancellation: VoucherCancellation | null;
  version: number;
  createdBy: UserRef | null;
  updatedBy: UserRef | null;
  postedBy: UserRef | null;
  postedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** POST /vouchers/preview: the voucher calculated, nothing saved. */
export interface VoucherPreview {
  voucher: Voucher;
  /** Null when no financial year covers the date. */
  numberPreview: string | null;
  period: {
    postingAllowed: boolean;
    reason: string | null;
    message: string | null;
  };
  /** Sales invoices to a customer with a credit limit. */
  creditLimit: {
    limit: string;
    balance: string;
    afterVoucher: string;
    exceeded: boolean;
  } | null;
}

// ---- The voucher console ----

export interface VoucherListItem {
  id: string;
  number: string | null;
  type: VoucherType;
  typeName: string;
  status: VoucherStatus;
  date: CalendarDate;
  party: NamedRef | null;
  reference: string;
  narration: string;
  /** In the party's currency. */
  total: string;
  currency: string | null;
  baseTotal: string;
  paymentStatus: PaymentStatus | null;
  outstanding: string | null;
  createdBy: UserRef | null;
  createdAt: string;
  version: number;
}

export type VoucherSortField = "date" | "number" | "total" | "createdAt";

export interface VoucherListParams {
  page: number;
  limit: number;
  sortBy: VoucherSortField;
  order: "asc" | "desc";
  /** Comma-separated. */
  type?: string;
  status?: string;
  paymentStatus?: PaymentStatus;
  partyId?: string;
  createdBy?: string;
  /** Maker–checker: drafts the current user may post (not created or last edited by them). */
  awaitingApproval?: boolean;
  dateFrom?: CalendarDate;
  dateTo?: CalendarDate;
  amountMin?: string;
  amountMax?: string;
  search?: string;
}

export interface VoucherListResponse {
  vouchers: VoucherListItem[];
  pagination: Pagination;
}

export interface BulkPostResult {
  posted: number;
  failed: number;
  results: {
    voucherId: string;
    ok: boolean;
    number: string | null;
    error: {
      code: string;
      message: string;
      fields?: Record<string, string>;
    } | null;
  }[];
}
