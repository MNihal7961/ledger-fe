// Voucher maths for live totals, mirroring the server (ledger-be posting.service.ts):
// every value is an exact integer (fils for money, thousandths for quantities,
// hundredths for percentages) held in a BigInt, and each line value is rounded
// half-up to 1 fil. No floats are added or multiplied. The server recalculates
// everything on save; this only lets the form show totals as you type.

const MONEY = /^(\d{1,13})(?:\.(\d{1,2}))?$/;
const SIGNED_MONEY = /^(-?)(\d{1,13})(?:\.(\d{1,2}))?$/;
const QUANTITY = /^(\d{1,9})(?:\.(\d{1,3}))?$/;
const PERCENT = /^(\d{1,3})(?:\.(\d{1,2}))?$/;

const clean = (value: string) => value.replace(/[\s,]/g, "");

/** "1,250.5" → 125050n fils; null for anything the API would reject. */
export const toMinor = (value: string): bigint | null => {
  const match = MONEY.exec(clean(value));
  if (!match) return null;
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
};

/** Like toMinor, but allows a minus sign (round off). */
export const toSignedMinor = (value: string): bigint | null => {
  const match = SIGNED_MONEY.exec(clean(value));
  if (!match) return null;
  const minor =
    BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -minor : minor;
};

/** 125050n → "1250.50", the API's format. */
export const fromMinor = (minor: bigint): string => {
  const sign = minor < 0n ? "-" : "";
  const abs = minor < 0n ? -minor : minor;
  return `${sign}${abs / 100n}.${String(abs % 100n).padStart(2, "0")}`;
};

/** "2.5" → 2500n thousandths; above 0, up to 3 decimals. */
const toThousandths = (value: string): bigint | null => {
  const match = QUANTITY.exec(clean(value));
  if (!match) return null;
  const qty =
    BigInt(match[1]) * 1000n + BigInt((match[2] ?? "").padEnd(3, "0"));
  return qty > 0n ? qty : null;
};

/** "5.25" → 525n hundredths; 0 to 100, up to 2 decimals. */
const toHundredths = (value: string): bigint | null => {
  const match = PERCENT.exec(clean(value));
  if (!match) return null;
  const percent =
    BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
  return percent <= 10_000n ? percent : null;
};

/** numerator ÷ denominator, rounded half-up (values here are never negative). */
const roundDivHalfUp = (numerator: bigint, denominator: bigint) =>
  (numerator * 2n + denominator) / (denominator * 2n);

export interface LineValues {
  qty: string;
  rate: string;
  discountPercent: string;
  taxRate: string;
}

export interface LineAmounts {
  amount: bigint;
  discount: bigint;
  net: bigint;
  vat: bigint;
  total: bigint;
}

/**
 * amount = qty × rate, discount = amount × % ÷ 100, net = amount − discount,
 * VAT = net × % ÷ 100, total = net + VAT. Null until every value is valid.
 */
export const calculateLine = ({
  qty,
  rate,
  discountPercent,
  taxRate,
}: LineValues): LineAmounts | null => {
  const q = toThousandths(qty);
  const r = toMinor(rate);
  const d = toHundredths(discountPercent || "0");
  const t = toHundredths(taxRate);
  if (q === null || r === null || d === null || t === null) return null;

  const amount = roundDivHalfUp(q * r, 1000n);
  const discount = roundDivHalfUp(amount * d, 10_000n);
  const net = amount - discount;
  const vat = roundDivHalfUp(net * t, 10_000n);
  return { amount, discount, net, vat, total: net + vat };
};

export interface VoucherTotals extends LineAmounts {
  roundOff: bigint;
}

/** Totals are the sum of the already-rounded lines, plus the round off. */
export const sumLines = (
  lines: LineAmounts[],
  roundOff: bigint,
): VoucherTotals => {
  const sum = (key: keyof LineAmounts) =>
    lines.reduce((total, line) => total + line[key], 0n);
  return {
    amount: sum("amount"),
    discount: sum("discount"),
    net: sum("net"),
    vat: sum("vat"),
    roundOff,
    total: sum("total") + roundOff,
  };
};

export interface JournalSums {
  debit: bigint;
  credit: bigint;
  /** debit − credit: 0 when balanced. */
  difference: bigint;
}

/** Sums a journal's sides, skipping cells that aren't amounts yet. */
export const sumJournal = (
  entries: { debit?: string; credit?: string }[],
): JournalSums => {
  let debit = 0n;
  let credit = 0n;
  for (const entry of entries) {
    debit += toMinor(entry.debit ?? "") ?? 0n;
    credit += toMinor(entry.credit ?? "") ?? 0n;
  }
  return { debit, credit, difference: debit - credit };
};
