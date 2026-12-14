export interface Currency {
  /** ISO 4217 code, as the API stores it. */
  code: string;
  name: string;
}

// Currencies offered when creating a company. Gulf currencies first, since the
// app is built around UAE VAT; the API accepts any 3-letter code.
export const CURRENCIES: Currency[] = [
  { code: "AED", name: "UAE dirham" },
  { code: "SAR", name: "Saudi riyal" },
  { code: "QAR", name: "Qatari riyal" },
  { code: "KWD", name: "Kuwaiti dinar" },
  { code: "BHD", name: "Bahraini dinar" },
  { code: "OMR", name: "Omani rial" },
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British pound" },
  { code: "INR", name: "Indian rupee" },
  { code: "PKR", name: "Pakistani rupee" },
  { code: "EGP", name: "Egyptian pound" },
  { code: "JOD", name: "Jordanian dinar" },
  { code: "CNY", name: "Chinese yuan" },
  { code: "JPY", name: "Japanese yen" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "CHF", name: "Swiss franc" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "AUD", name: "Australian dollar" },
];

/** "AED · UAE dirham"; just the code for a currency not in the list. */
export const currencyLabel = (code: string): string => {
  const currency = CURRENCIES.find((item) => item.code === code);
  return currency ? `${currency.code} · ${currency.name}` : code;
};
