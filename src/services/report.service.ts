import type { LedgerQuery } from "../interface/ledger.ts";
import type {
  ReportByKind,
  ReportKind,
  ReportParams,
} from "../interface/report.ts";
import { apiClient } from "./api/apiClient.ts";
import { downloadFile } from "./api/download.ts";

// read only: every figure is totalled on the server
class ReportService {
  async getReport<K extends ReportKind>(kind: K, params: ReportParams) {
    const response = await apiClient.get<ReportByKind[K]>(`/reports/${kind}`, {
      params,
    });
    return response.data;
  }

  // the server ignores paging for CSV: the whole period, up to 10,000 rows
  exportReport(kind: ReportKind, params: ReportParams) {
    return downloadFile(`/reports/${kind}`, { ...params, format: "csv" }, kind);
  }

  // an account's or party's statement for the whole period
  exportStatement(
    kind: "account" | "party",
    id: string,
    { from, to }: Pick<LedgerQuery, "from" | "to">,
  ) {
    return downloadFile(
      `/ledgers/${kind === "account" ? "accounts" : "parties"}/${id}`,
      { from, to, format: "csv" },
      `${kind}-statement`,
    );
  }
}

const reportService = new ReportService();

export default reportService;
