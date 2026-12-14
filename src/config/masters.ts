import type { FormRule } from "antd";
import type { AccountGroup } from "../interface/master.ts";
import { isValidAmount, isValidPercent } from "../utils/money.ts";

export const ACCOUNT_GROUPS: {
  value: AccountGroup;
  label: string;
  plural: string;
  /** antd Tag colour. */
  color: string;
}[] = [
  { value: "asset", label: "Asset", plural: "Assets", color: "blue" },
  {
    value: "liability",
    label: "Liability",
    plural: "Liabilities",
    color: "orange",
  },
  { value: "equity", label: "Equity", plural: "Equity", color: "purple" },
  { value: "income", label: "Income", plural: "Income", color: "green" },
  { value: "expense", label: "Expense", plural: "Expenses", color: "volcano" },
];

export const accountGroup = (value: AccountGroup) =>
  ACCOUNT_GROUPS.find((group) => group.value === value) ?? ACCOUNT_GROUPS[0];

export const ITEM_UNITS = [
  "pcs",
  "box",
  "kg",
  "g",
  "ltr",
  "m",
  "hr",
  "service",
];

export const toUpperCase = (value?: string) => value?.toUpperCase();

/** A master's code, as the API checks it: starts with a letter or digit, then . _ - too. */
export const codeRules = (max: number): FormRule[] => [
  { required: true, message: "Enter a code" },
  {
    pattern: new RegExp(`^[A-Z0-9][A-Z0-9._-]{0,${max - 1}}$`),
    message: `Up to ${max} letters, digits, dots, dashes or underscores`,
  },
];

/** An amount with up to 2 decimals, 0 or more. Empty passes unless `required`. */
export const amountRules = (required?: string): FormRule[] => [
  ...(required ? [{ required: true, message: required }] : []),
  {
    validator: (_, value?: string) =>
      !value || isValidAmount(value)
        ? Promise.resolve()
        : Promise.reject(new Error("Enter an amount like 1250 or 1250.50")),
  },
];

export const percentRules: FormRule[] = [
  { required: true, message: "Enter a rate" },
  {
    validator: (_, value?: string) =>
      !value || isValidPercent(value)
        ? Promise.resolve()
        : Promise.reject(new Error("0 to 100, up to 2 decimals")),
  },
];
