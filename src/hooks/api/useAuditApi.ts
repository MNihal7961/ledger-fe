import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type {
  AuditLogFilters,
  AuditLogListParams,
} from "../../interface/audit.ts";
import * as auditService from "../../services/audit.service.ts";
import { queryKeys } from "./queryKeys.ts";

export const useVoucherHistoryQuery = (voucherId: string, enabled = true) =>
  useQuery({
    queryKey: queryKeys.voucherHistory(voucherId),
    queryFn: () => auditService.getVoucherHistory(voucherId),
    enabled: enabled && Boolean(voucherId),
  });

/** Keeps the last page on screen while the next one loads. */
export const useAuditLogsQuery = (params: AuditLogListParams) =>
  useQuery({
    queryKey: queryKeys.auditLogs(params),
    queryFn: () => auditService.listAuditLogs(params),
    placeholderData: keepPreviousData,
  });

/** Downloads the filtered report as CSV. */
export const useExportAuditLogsMutation = () =>
  useMutation({
    mutationFn: (filters: AuditLogFilters) =>
      auditService.exportAuditLogs(filters),
    onSuccess: ({ blob, fileName }) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
