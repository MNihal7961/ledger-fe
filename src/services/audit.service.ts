import type {
  AuditLogFilters,
  AuditLogListParams,
  AuditLogListResponse,
  VoucherHistory,
} from "../interface/audit.ts";
import { apiClient } from "./api/apiClient.ts";
import { downloadFile, type DownloadedFile } from "./api/download.ts";

// Read only: the server writes audit entries itself and never changes them.

export const getVoucherHistory = async (
  voucherId: string,
): Promise<VoucherHistory> => {
  const { data } = await apiClient.get<VoucherHistory>(
    `/vouchers/${voucherId}/history`,
  );
  return data;
};

export const listAuditLogs = async (
  params: AuditLogListParams,
): Promise<AuditLogListResponse> => {
  const { data } = await apiClient.get<AuditLogListResponse>("/audit-logs", {
    params,
  });
  return data;
};

/** The filtered report as a CSV file (newest first, up to 10,000 rows). */
export const exportAuditLogs = (
  filters: AuditLogFilters,
): Promise<DownloadedFile> =>
  downloadFile("/audit-logs/export", filters, "audit-log");
