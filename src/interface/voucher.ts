import type { CalendarDate } from "./period.ts";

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

// ---- Request bodies (strict on the server: no number, status or totals) ----

interface VoucherHeaderInput {
  date: CalendarDate;
  reference?: string;
  narration?: string;
  /** Save and post in one step (needs voucher.post); otherwise a draft. */
  post?: boolean;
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
  lines: VoucherLineInput[];
  /** Adjustment to the total, −0.99 to 0.99. */
  roundOff?: string;
}

export interface PaymentVoucherInput extends VoucherHeaderInput {
  type: PaymentVoucherType;
  partyId: string;
  cashBankAccountId: string;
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
  totals: VoucherTotalsView;
  /** The debit and credit rows posting writes (or wrote). */
  ledger: { rows: LedgerRow[]; totalDebit: string; totalCredit: string };
  version: number;
  createdBy: { id: string; name: string } | null;
  postedBy: { id: string; name: string } | null;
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
