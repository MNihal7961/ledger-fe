import { fromMinor, toMinor } from "./voucherMath.ts";

// rates are base units for 1 foreign unit (3.6725 AED per USD), held in millionths like the server;
// conversions round half-up to a fil, as ledger-be utils/money.ts toBase / fromBase

const RATE = /^(\d{1,6})(?:\.(\d{1,6}))?$/;
const SCALE = 1_000_000n;

// "3.6725" → 3672500n; null unless above 0 with up to 6 decimals
export const toMicros = (rate: string): bigint | null => {
  const match = RATE.exec(rate.trim());
  if (!match) return null;
  const micros =
    BigInt(match[1]) * SCALE + BigInt((match[2] ?? "").padEnd(6, "0"));
  return micros > 0n ? micros : null;
};

export const isValidRate = (rate: string): boolean => toMicros(rate) !== null;

export const toBaseMinor = (minor: bigint, rate: string): bigint | null => {
  const micros = toMicros(rate);
  if (micros === null) return null;
  const product = minor * micros;
  const abs = product < 0n ? -product : product;
  const rounded = (abs * 2n + SCALE) / (SCALE * 2n);
  return product < 0n ? -rounded : rounded;
};

// e.g. an item's price
export const fromBaseMinor = (minor: bigint, rate: string): bigint | null => {
  const micros = toMicros(rate);
  if (micros === null) return null;
  return (minor * SCALE * 2n + micros) / (micros * 2n);
};

export const foreignPrice = (price: string, rate: string): string | null => {
  const minor = toMinor(price);
  const converted = minor === null ? null : fromBaseMinor(minor, rate);
  return converted === null ? null : fromMinor(converted);
};

export const isForeign = (
  currency: string | null | undefined,
  baseCurrency: string,
): boolean => Boolean(currency) && currency !== baseCurrency;
