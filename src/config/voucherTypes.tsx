import {
  CreditCardOutlined,
  FileTextOutlined,
  ImportOutlined,
  RollbackOutlined,
  ShoppingCartOutlined,
  SwapOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import type { VoucherType } from "../interface/voucher.ts";

export interface VoucherTypeInfo {
  /** Goes into the number: DXB-SI-2026-00001. */
  code: VoucherType;
  name: string;
  plural: string;
  path: string;
  description: string;
  icon: ReactNode;
  /** Tile tone, shared with the dashboard's shortcuts. */
  tone: "blue" | "green" | "amber" | "violet" | "slate" | "red";
}

/** The seven voucher types, in menu order. One source for the menu and the pages. */
export const VOUCHER_TYPES: VoucherTypeInfo[] = [
  {
    code: "SI",
    name: "Sales invoice",
    plural: "Sales invoices",
    path: "/vouchers/sales-invoices",
    description: "Bill customers and track what they owe.",
    icon: <FileTextOutlined />,
    tone: "blue",
  },
  {
    code: "PI",
    name: "Purchase invoice",
    plural: "Purchase invoices",
    path: "/vouchers/purchase-invoices",
    description: "Record bills from suppliers.",
    icon: <ShoppingCartOutlined />,
    tone: "slate",
  },
  {
    code: "RV",
    name: "Receipt",
    plural: "Receipts",
    path: "/vouchers/receipts",
    description: "Record money received from customers.",
    icon: <WalletOutlined />,
    tone: "green",
  },
  {
    code: "PV",
    name: "Payment",
    plural: "Payments",
    path: "/vouchers/payments",
    description: "Record money paid to suppliers.",
    icon: <CreditCardOutlined />,
    tone: "amber",
  },
  {
    code: "JV",
    name: "Journal",
    plural: "Journals",
    path: "/vouchers/journals",
    description: "Adjust ledgers with balanced entries.",
    icon: <SwapOutlined />,
    tone: "violet",
  },
  {
    code: "CN",
    name: "Credit note",
    plural: "Credit notes",
    path: "/vouchers/credit-notes",
    description: "Reduce what a customer owes, for returns or discounts.",
    icon: <RollbackOutlined />,
    tone: "red",
  },
  {
    code: "DN",
    name: "Debit note",
    plural: "Debit notes",
    path: "/vouchers/debit-notes",
    description: "Reduce what you owe a supplier, for returns.",
    icon: <ImportOutlined />,
    tone: "slate",
  },
];

export const voucherType = (code: VoucherType): VoucherTypeInfo =>
  VOUCHER_TYPES.find((type) => type.code === code) ?? VOUCHER_TYPES[0];

/** Opens the new-voucher drawer on the type's page. */
export const newVoucherPath = (type: VoucherTypeInfo): string =>
  `${type.path}?new`;
