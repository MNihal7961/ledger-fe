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
