// amounts stay strings ("1250.50") end to end, the server stores integer fils;
// nothing here turns money into a float

// up to 13 digits and 2 decimals, not negative
export const AMOUNT_PATTERN = /^\d{1,13}(\.\d{1,2})?$/;

export const normalizeAmount = (value: string): string =>
  value.replace(/[\s,]/g, "");

export const isValidAmount = (value: string): boolean =>
  AMOUNT_PATTERN.test(normalizeAmount(value));

// "1250.5" → "1,250.50"; text that isn't an amount is left as it is
export const formatAmount = (value: string): string => {
  const normalized = normalizeAmount(value);
  const sign = normalized.startsWith("-") ? "-" : "";
  const clean = sign ? normalized.slice(1) : normalized;
  if (!AMOUNT_PATTERN.test(clean)) return value;
  const [whole, fraction = ""] = clean.split(".");
  const grouped = whole
    .replace(/^0+(?=\d)/, "")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${grouped}.${fraction.padEnd(2, "0")}`;
};

// 0–100, up to 2 decimals
export const isValidPercent = (value: string): boolean =>
  /^\d{1,3}(\.\d{1,2})?$/.test(value.trim()) && Number(value) <= 100;
