import { apiClient } from "./apiClient.ts";

export interface DownloadedFile {
  blob: Blob;
  fileName: string;
}

/**
 * GETs a file (CSV exports). The name comes from Content-Disposition when the
 * server exposes it (CORS); otherwise `<baseName>-<today>.csv`, as the server
 * would name it.
 */
export const downloadFile = async (
  url: string,
  params: object,
  baseName: string,
): Promise<DownloadedFile> => {
  const response = await apiClient.get<Blob>(url, {
    params,
    responseType: "blob",
  });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const fileName =
    /filename="?([^";]+)"?/.exec(disposition)?.[1] ??
    `${baseName}-${new Date().toISOString().slice(0, 10)}.csv`;
  return { blob: response.data, fileName };
};

/** Hands a downloaded file to the browser to save. */
export const saveFile = ({ blob, fileName }: DownloadedFile): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
