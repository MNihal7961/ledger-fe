import { useSearchParams } from "react-router";
import {
  useDownloadMutation,
  useReportQuery,
} from "../../hooks/api/useReportApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { ReportKind } from "../../interface/report.ts";
import { exportReport } from "../../services/report.service.ts";
import {
  readReportSearch,
  reportSearch,
  toReportParams,
  type ReportSearch,
} from "../../utils/reports.ts";

/**
 * A report page's state: its choices in the address, the figures, and its CSV
 * export. "All branches" needs report.view on a company-wide role (Admin); for
 * anyone else the address can't ask for it.
 */
export const useReportPage = <K extends ReportKind>(
  kind: K,
  limit?: number,
) => {
  const can = usePermission();
  const canAllBranches = can("report.view", "global");
  const [params, setParams] = useSearchParams();
  const read = readReportSearch(params);
  const search: ReportSearch = canAllBranches
    ? read
    : { ...read, scope: "branch" };
  const update = (change: Partial<ReportSearch>) =>
    setParams(reportSearch({ ...search, page: 1, ...change }));

  const apiParams = toReportParams(kind, search, limit);
  const report = useReportQuery(kind, apiParams);
  const download = useDownloadMutation();

  return {
    search,
    update,
    report,
    canAllBranches,
    exporting: download.isPending,
    exportCsv: () => download.mutate(() => exportReport(kind, apiParams)),
  };
};
