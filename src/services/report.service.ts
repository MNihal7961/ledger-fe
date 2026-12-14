import type { LedgerQuery } from "../interface/ledger.ts";
import type {
  ReportByKind,
  ReportKind,
  ReportParams,
} from "../interface/report.ts";
import { apiClient } from "./api/apiClient.ts";
import { downloadFile, type DownloadedFile } from "./api/download.ts";

// Read only. Every figure is totalled on the server; the page only lays it out.

export const getReport = async <K extends ReportKind>(
  kind: K,
  params: ReportParams,
): Promise<ReportByKind[K]> => {
  const { data } = await apiClient.get<ReportByKind[K]>(`/reports/${kind}`, {
    params,
  });
  return data;
};

/** The same report as CSV. */
export const exportReport = (
  kind: ReportKind,
  params: ReportParams,
): Promise<DownloadedFile> =>
  // The server ignores paging for CSV: the whole period, up to 10,000 rows.
  downloadFile(`/reports/${kind}`, { ...params, format: "csv" }, kind);

/** An account's or party's statement as CSV, for the whole period. */
export const exportStatement = (
  kind: "account" | "party",
  id: string,
  { from, to }: Pick<LedgerQuery, "from" | "to">,
): Promise<DownloadedFile> =>
  downloadFile(
    `/ledgers/${kind === "account" ? "accounts" : "parties"}/${id}`,
    { from, to, format: "csv" },
    `${kind}-statement`,
  );
