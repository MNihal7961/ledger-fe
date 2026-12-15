import type {
  AuditLogFilters,
  AuditLogListParams,
  AuditLogListResponse,
  VoucherHistory,
} from "../interface/audit.ts";
import { apiClient } from "./api/apiClient.ts";
import { downloadFile } from "./api/download.ts";

// read only: the server writes audit entries itself and never changes them
class AuditService {
  async getVoucherHistory(voucherId: string) {
    const response = await apiClient.get<VoucherHistory>(
      `/vouchers/${voucherId}/history`,
    );
    return response.data;
  }

  async listAuditLogs(params: AuditLogListParams) {
    const response = await apiClient.get<AuditLogListResponse>("/audit-logs", {
      params,
    });
    return response.data;
  }

  // newest first, up to 10,000 rows
  exportAuditLogs(filters: AuditLogFilters) {
    return downloadFile("/audit-logs/export", filters, "audit-log");
  }
}

const auditService = new AuditService();

export default auditService;
