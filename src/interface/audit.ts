import type { CalendarDate } from "./period.ts";
import type { Pagination } from "./user.ts";
import type { VoucherStatus, VoucherType } from "./voucher.ts";

export type AuditAction =
  | "voucher.create"
  | "voucher.update"
  | "voucher.post"
  | "voucher.cancel"
  | "voucher.delete"
  | "auth.login"
  | "auth.login_failed"
  | "auth.logout";

export type AuditEntityType = "voucher" | "user";

/** One field that differs: `lines.1.qty` 3 → 4. Null `from`: added; null `to`: removed. */
export interface AuditChange {
  path: string;
  from: unknown;
  to: unknown;
}

export interface AuditLog {
  id: string;
  /** ISO timestamp. */
  at: string;
  action: AuditAction;
  user: { id: string; name: string; email: string } | null;
  /** The address typed, for sign-ins (also failed ones with no user). */
  email: string | null;
  branch: { id: string; code: string; name: string } | null;
  entity: { type: AuditEntityType; id: string | null; label: string };
  /** A cancellation's reason, "Copied from …", why a sign-in failed. */
  note: string;
  ipAddress: string | null;
  userAgent: string | null;
  changes: AuditChange[];
}

/** How a voucher read at that moment: names and amounts, not ids. */
export interface VoucherSnapshot {
  number: string | null;
  type: VoucherType;
  status: VoucherStatus;
  date: CalendarDate;
  party: string | null;
  cashBankAccount: string | null;
  reference: string;
  narration: string;
  totals: { net: string; vat: string; roundOff: string; total: string };
  cancelReason: string | null;
}

export interface VoucherHistoryEntry extends AuditLog {
  before: VoucherSnapshot | null;
  after: VoucherSnapshot | null;
}

export interface VoucherHistory {
  voucher: {
    id: string;
    number: string | null;
    type: VoucherType;
    status: VoucherStatus;
  };
  /** Oldest first. */
  history: VoucherHistoryEntry[];
}

export interface AuditLogFilters {
  /** Comma-separated. */
  action?: string;
  entityType?: AuditEntityType;
  entityId?: string;
  userId?: string;
  branchId?: string;
  dateFrom?: CalendarDate;
  dateTo?: CalendarDate;
  search?: string;
}

export interface AuditLogListParams extends AuditLogFilters {
  page: number;
  limit: number;
}

export interface AuditLogListResponse {
  logs: AuditLog[];
  pagination: Pagination;
}
