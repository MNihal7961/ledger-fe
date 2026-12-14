import type {
  AuditLogFilters,
  AuditLogListParams,
  AuditLogListResponse,
  VoucherHistory,
} from "../interface/audit.ts";
import { apiClient } from "./api/apiClient.ts";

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
export const exportAuditLogs = async (
  filters: AuditLogFilters,
): Promise<{ blob: Blob; fileName: string }> => {
  const response = await apiClient.get<Blob>("/audit-logs/export", {
    params: filters,
    responseType: "blob",
  });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const fileName =
    /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? "audit-log.csv";
  return { blob: response.data, fileName };
};
