import type { Location } from "react-router";
import type { PartyType } from "../interface/master.ts";

export const PATHS = {
  home: "/",
  login: "/login",
  profile: "/profile",
  vouchers: "/vouchers",
  companies: "/admin/companies",
  users: "/admin/users",
  roles: "/admin/roles",
  financialYears: "/admin/financial-years",
  accounts: "/masters/accounts",
  customers: "/masters/customers",
  suppliers: "/masters/suppliers",
  items: "/masters/items",
  taxes: "/masters/taxes",
  reports: "/reports",
  accountLedger: "/reports/account-ledger",
  customerLedger: "/reports/customer-ledger",
  supplierLedger: "/reports/supplier-ledger",
  trialBalance: "/reports/trial-balance",
  dayBook: "/reports/day-book",
  profitAndLoss: "/reports/profit-and-loss",
  balanceSheet: "/reports/balance-sheet",
  partyAgeing: "/reports/party-ageing",
  vatReport: "/reports/vat",
  audit: "/audit",
} as const;

export type LedgerKind = "account" | PartyType;

const LEDGER_PATHS: Record<LedgerKind, string> = {
  account: PATHS.accountLedger,
  customer: PATHS.customerLedger,
  supplier: PATHS.supplierLedger,
};

/** An account's or party's ledger page, opened on it. */
export const ledgerPath = (kind: LedgerKind, id?: string): string =>
  id
    ? `${LEDGER_PATHS[kind]}?id=${encodeURIComponent(id)}`
    : LEDGER_PATHS[kind];

export const companyPath = (companyId: string): string =>
  `${PATHS.companies}/${companyId}`;

export interface LoginLocationState {
  from?: Location;
}
