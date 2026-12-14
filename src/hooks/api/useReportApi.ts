import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { ReportKind, ReportParams } from "../../interface/report.ts";
import { saveFile, type DownloadedFile } from "../../services/api/download.ts";
import * as reportService from "../../services/report.service.ts";
import { queryKeys } from "./queryKeys.ts";

/** Keeps the last figures on screen while new choices load. */
export const useReportQuery = <K extends ReportKind>(
  kind: K,
  params: ReportParams,
  enabled = true,
) =>
  useQuery({
    queryKey: queryKeys.report(kind, params),
    queryFn: () => reportService.getReport(kind, params),
    placeholderData: keepPreviousData,
    enabled,
  });

/** Runs a CSV export and saves the file. */
export const useDownloadMutation = () =>
  useMutation({
    mutationFn: (download: () => Promise<DownloadedFile>) => download(),
    onSuccess: saveFile,
  });
