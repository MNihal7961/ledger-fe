import type {
  ListPartiesParams,
  PagedListParams,
} from "../../interface/master.ts";
import type { AuditLogListParams } from "../../interface/audit.ts";
import type { LedgerQuery } from "../../interface/ledger.ts";
import type { ReportKind, ReportParams } from "../../interface/report.ts";
import type { ListUsersParams } from "../../interface/user.ts";
import type {
  NextVoucherNumberParams,
  VoucherInput,
  VoucherListParams,
} from "../../interface/voucher.ts";

export const queryKeys = {
  myBranches: ["branches", "mine"] as const,
  companies: ["companies"] as const,
  company: (companyId: string) => ["companies", companyId] as const,
  companyBranches: (companyId: string) =>
    ["companies", companyId, "branches"] as const,
  roles: ["roles"] as const,
  permissions: ["permissions"] as const,
  users: ["users"] as const,
  userList: (params: ListUsersParams) => ["users", "list", params] as const,
  // Masters depend on the active branch's company, so a branch switch resets them.
  accounts: ["accounts"] as const,
  taxes: ["taxes"] as const,
  parties: ["parties"] as const,
  partyList: (params: ListPartiesParams) =>
    ["parties", "list", params] as const,
  items: ["items"] as const,
  itemList: (params: PagedListParams) => ["items", "list", params] as const,
  // Company-wide too: reset on a branch switch.
  financialYears: ["financialYears"] as const,
  periods: ["periods"] as const,
  lockDate: ["periods", "lockDate"] as const,
  periodCheck: (date: string) => ["periods", "check", date] as const,
  vouchers: ["vouchers"] as const,
  voucherList: (params: VoucherListParams) =>
    ["vouchers", "list", params] as const,
  nextVoucherNumber: (params: NextVoucherNumberParams) =>
    ["vouchers", "next-number", params] as const,
  voucher: (voucherId: string) => ["vouchers", "detail", voucherId] as const,
  // Under "vouchers", so every voucher change refreshes it.
  voucherHistory: (voucherId: string) =>
    ["vouchers", "history", voucherId] as const,
  voucherPreview: (input: VoucherInput) =>
    ["vouchers", "preview", input] as const,
  // Branch-scoped, and changed by every posting.
  ledgers: ["ledgers"] as const,
  accountLedger: (accountId: string, query: LedgerQuery) =>
    ["ledgers", "account", accountId, query] as const,
  partyLedger: (partyId: string, query: LedgerQuery) =>
    ["ledgers", "party", partyId, query] as const,
  // Branch-scoped (or the branch's company), and changed by every posting.
  reports: ["reports"] as const,
  report: (kind: ReportKind, params: ReportParams) =>
    ["reports", kind, params] as const,
  // Every branch at once: kept on a branch switch.
  auditLogs: (params: AuditLogListParams) => ["auditLogs", params] as const,
};
