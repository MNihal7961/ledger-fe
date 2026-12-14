import type { AccountGroup, PartyType } from "./master.ts";
import type { CalendarDate } from "./period.ts";
import type { Pagination } from "./user.ts";
import type { NamedRef, VoucherType } from "./voucher.ts";

export interface Balance {
  amount: string;
  side: "Dr" | "Cr" | null;
}

export interface LedgerRow {
  id: string;
  date: CalendarDate;
  voucherId: string;
  voucherNumber: string;
  voucherType: VoucherType;
  voucherTypeName: string;
  account: NamedRef | null;
  party: NamedRef | null;
  narration: string;
  debit: string;
  credit: string;
  isReversal: boolean;
  balance: Balance;
}

export interface LedgerStatement {
  period: { from: CalendarDate | null; to: CalendarDate | null };
  opening: Balance;
  /** Over the whole range, not just the page. */
  totals: { debit: string; credit: string };
  closing: Balance;
  rows: LedgerRow[];
  pagination: Pagination;
}

export interface AccountLedger extends LedgerStatement {
  account: NamedRef & { group: AccountGroup; isActive: boolean };
}

export interface PartyLedger extends LedgerStatement {
  party: NamedRef & {
    type: PartyType;
    creditLimit: string | null;
    isActive: boolean;
  };
}

export interface LedgerQuery {
  from?: CalendarDate;
  to?: CalendarDate;
  page: number;
  limit: number;
}
