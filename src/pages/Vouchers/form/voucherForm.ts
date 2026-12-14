import dayjs, { type Dayjs } from "dayjs";
import type { PartyType } from "../../../interface/master.ts";
import type {
  ItemVoucherType,
  JournalEntryInput,
  PaymentVoucherType,
  VoucherInput,
  VoucherLineInput,
  VoucherType,
} from "../../../interface/voucher.ts";
import { fromDayjs } from "../../../utils/calendarDate.ts";
import {
  sumJournal,
  toMinor,
  toSignedMinor,
} from "../../../utils/voucherMath.ts";

// The voucher form's values and how they become API bodies. Pure: no React.

export interface LineFormValues {
  itemId?: string;
  qty: string;
  rate: string;
  discountPercent: string;
  taxId?: string;
}

export interface EntryFormValues {
  accountId?: string;
  partyId?: string | null;
  description: string;
  debit: string;
  credit: string;
}

export interface VoucherFormValues {
  date: Dayjs;
  partyId?: string;
  reference: string;
  narration: string;
  // Item vouchers
  lines: LineFormValues[];
  roundOff: string;
  // Receipts and payments
  cashBankAccountId?: string;
  amount: string;
  // Journals
  entries: EntryFormValues[];
}

export type VoucherKind = "item" | "payment" | "journal";

export const kindOf = (type: VoucherType): VoucherKind =>
  type === "JV"
    ? "journal"
    : type === "RV" || type === "PV"
      ? "payment"
      : "item";

/** Customers for sales, credit notes and receipts; suppliers for the rest. */
export const PARTY_TYPE: Record<Exclude<VoucherType, "JV">, PartyType> = {
  SI: "customer",
  CN: "customer",
  RV: "customer",
  PI: "supplier",
  DN: "supplier",
  PV: "supplier",
};

export const emptyLine = (): LineFormValues => ({
  qty: "1",
  rate: "",
  discountPercent: "",
});

export const emptyEntry = (): EntryFormValues => ({
  partyId: null,
  description: "",
  debit: "",
  credit: "",
});

export const initialValues = (
  type: VoucherType,
  defaults: { cashBankAccountId?: string } = {},
): VoucherFormValues => ({
  date: dayjs(),
  reference: "",
  narration: "",
  lines: kindOf(type) === "item" ? [emptyLine()] : [],
  roundOff: "",
  cashBankAccountId: defaults.cashBankAccountId,
  amount: "",
  entries: kindOf(type) === "journal" ? [emptyEntry(), emptyEntry()] : [],
});

const QUANTITY = /^\d{1,9}(\.\d{1,3})?$/;
const PERCENT = /^\d{1,3}(\.\d{1,2})?$/;
const clean = (value: string) => value.replace(/[\s,]/g, "");

export const isValidQuantity = (value: string) =>
  QUANTITY.test(clean(value)) && /[1-9]/.test(value);
export const isValidPercent = (value: string) =>
  PERCENT.test(value.trim()) && Number(value) <= 100;
/** −0.99 to 0.99. */
export const isValidRoundOff = (value: string) => {
  const minor = toSignedMinor(value);
  return minor !== null && minor >= -99n && minor <= 99n;
};

const lineIsComplete = (line: LineFormValues) =>
  Boolean(line.itemId) &&
  isValidQuantity(line.qty) &&
  (!line.rate.trim() || toMinor(line.rate) !== null) &&
  (!line.discountPercent.trim() || isValidPercent(line.discountPercent));

const toLineInput = (line: LineFormValues): VoucherLineInput => ({
  itemId: line.itemId as string,
  qty: clean(line.qty),
  ...(line.rate.trim() && { rate: clean(line.rate) }),
  ...(line.discountPercent.trim() && {
    discountPercent: line.discountPercent.trim(),
  }),
  ...(line.taxId && { taxId: line.taxId }),
});

const positive = (value: string) => {
  const minor = toMinor(value);
  return minor !== null && minor > 0n;
};

const toEntryInput = (entry: EntryFormValues): JournalEntryInput => ({
  accountId: entry.accountId as string,
  partyId: entry.partyId || null,
  description: entry.description.trim(),
  ...(positive(entry.debit) && { debit: clean(entry.debit) }),
  ...(positive(entry.credit) && { credit: clean(entry.credit) }),
});

interface ToInputOptions {
  /** Save and post (true), or save a draft. Ignored for previews. */
  post?: boolean;
  /**
   * For the live preview: skip unfinished rows and return null until there's
   * enough to calculate, rather than sending something the server will reject.
   */
  preview?: boolean;
}

/** The API body for the form's current values, or null when a preview can't run yet. */
export const toVoucherInput = (
  type: VoucherType,
  values: VoucherFormValues,
  { post = false, preview = false }: ToInputOptions = {},
): VoucherInput | null => {
  // A form watched before it mounts reports {}: nothing to preview yet.
  if (!values.date) return null;
  const header = {
    date: fromDayjs(values.date),
    reference: (values.reference ?? "").trim(),
    narration: (values.narration ?? "").trim(),
    post: preview ? false : post,
  };

  switch (kindOf(type)) {
    case "item": {
      const lines = preview
        ? values.lines.filter(lineIsComplete)
        : values.lines;
      if (preview && (!values.partyId || lines.length === 0)) return null;
      const roundOff = values.roundOff.trim();
      return {
        type: type as ItemVoucherType,
        ...header,
        partyId: values.partyId as string,
        lines: lines.map(toLineInput),
        roundOff:
          !roundOff || (preview && !isValidRoundOff(roundOff))
            ? "0"
            : clean(roundOff),
      };
    }
    case "payment": {
      if (
        preview &&
        (!values.partyId ||
          !values.cashBankAccountId ||
          !positive(values.amount))
      ) {
        return null;
      }
      return {
        type: type as PaymentVoucherType,
        ...header,
        partyId: values.partyId as string,
        cashBankAccountId: values.cashBankAccountId as string,
        amount: clean(values.amount),
      };
    }
    case "journal": {
      const entries = preview
        ? values.entries.filter(
            (entry) =>
              entry.accountId &&
              positive(entry.debit) !== positive(entry.credit),
          )
        : values.entries;
      if (preview) {
        const sums = sumJournal(entries);
        if (entries.length < 2 || sums.debit === 0n || sums.difference !== 0n)
          return null;
      }
      return { type: "JV", ...header, entries: entries.map(toEntryInput) };
    }
  }
};
