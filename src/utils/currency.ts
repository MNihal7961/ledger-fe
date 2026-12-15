import { fromMinor, toMinor } from "./voucherMath.ts";

// Exchange rates: base-currency units for 1 foreign unit (3.6725 AED per USD), held
// as an integer in millionths like the server. Conversions round half-up to a fil,
// mirroring ledger-be utils/money.ts toBase / fromBase.

const RATE = /^(\d{1,6})(?:\.(\d{1,6}))?$/;
const SCALE = 1_000_000n;

/** "3.6725" → 3672500n; null unless above 0 with up to 6 decimals. */
export const toMicros = (rate: string): bigint | null => {
  const match = RATE.exec(rate.trim());
  if (!match) return null;
  const micros =
    BigInt(match[1]) * SCALE + BigInt((match[2] ?? "").padEnd(6, "0"));
  return micros > 0n ? micros : null;
};

export const isValidRate = (rate: string): boolean => toMicros(rate) !== null;

/** An amount in the foreign currency, in the base currency. */
export const toBaseMinor = (minor: bigint, rate: string): bigint | null => {
  const micros = toMicros(rate);
  if (micros === null) return null;
  const product = minor * micros;
  const abs = product < 0n ? -product : product;
  const rounded = (abs * 2n + SCALE) / (SCALE * 2n);
  return product < 0n ? -rounded : rounded;
};

/** A base-currency amount (an item's price) in the foreign currency. */
export const fromBaseMinor = (minor: bigint, rate: string): bigint | null => {
  const micros = toMicros(rate);
  if (micros === null) return null;
  return (minor * SCALE * 2n + micros) / (micros * 2n);
};

/** An item's price ("50.00", base currency) at the rate, as the API writes amounts. */
export const foreignPrice = (price: string, rate: string): string | null => {
  const minor = toMinor(price);
  const converted = minor === null ? null : fromBaseMinor(minor, rate);
  return converted === null ? null : fromMinor(converted);
};

export const isForeign = (
  currency: string | null | undefined,
  baseCurrency: string,
): boolean => Boolean(currency) && currency !== baseCurrency;
