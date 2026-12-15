import type {
  BulkPostResult,
  NextVoucherNumber,
  NextVoucherNumberParams,
  Voucher,
  VoucherInput,
  VoucherListParams,
  VoucherListResponse,
  VoucherPreview,
} from "../interface/voucher.ts";
import { apiClient } from "./api/apiClient.ts";

// The server numbers, calculates and posts every voucher; the client sends only
// what the user chose and typed.

/** Silent: callers show a missing financial year in place, not as a toast. */
export const previewNextNumber = async (
  params: NextVoucherNumberParams,
): Promise<NextVoucherNumber> => {
  const { data } = await apiClient.get<NextVoucherNumber>(
    "/vouchers/next-number",
    { params, silent: true },
  );
  return data;
};

/** Calculates the voucher and its ledger rows without saving. Silent: shown in the form. */
export const previewVoucher = async (
  input: VoucherInput,
): Promise<VoucherPreview> => {
  const { data } = await apiClient.post<VoucherPreview>(
    "/vouchers/preview",
    input,
    { silent: true },
  );
  return data;
};

export const createVoucher = async (input: VoucherInput): Promise<Voucher> => {
  const { data } = await apiClient.post<Voucher>("/vouchers", input);
  return data;
};

export const postVoucher = async (
  voucherId: string,
  version?: number,
): Promise<Voucher> => {
  const { data } = await apiClient.post<Voucher>(
    `/vouchers/${voucherId}/post`,
    version === undefined ? {} : { version },
  );
  return data;
};

export const listVouchers = async (
  params: VoucherListParams,
): Promise<VoucherListResponse> => {
  const { data } = await apiClient.get<VoucherListResponse>("/vouchers", {
    params,
  });
  return data;
};

/** Same body as create, plus the version that was loaded. */
export const updateVoucher = async (
  voucherId: string,
  input: VoucherInput,
): Promise<Voucher> => {
  const { data } = await apiClient.put<Voucher>(
    `/vouchers/${voucherId}`,
    input,
  );
  return data;
};

export const cancelVoucher = async (
  voucherId: string,
  body: { reason: string; version?: number },
): Promise<Voucher> => {
  const { data } = await apiClient.post<Voucher>(
    `/vouchers/${voucherId}/cancel`,
    body,
  );
  return data;
};

/** Drafts only. */
export const deleteVoucher = async (voucherId: string): Promise<void> => {
  await apiClient.delete(`/vouchers/${voucherId}`);
};

/** A new draft with the same party and lines, dated `date` (default today). */
export const copyVoucher = async (
  voucherId: string,
  date?: string,
): Promise<Voucher> => {
  const { data } = await apiClient.post<Voucher>(
    `/vouchers/${voucherId}/copy`,
    date ? { date } : {},
  );
  return data;
};

/** Each draft is posted on its own: one failure doesn't stop the rest. */
export const bulkPostVouchers = async (
  voucherIds: string[],
): Promise<BulkPostResult> => {
  const { data } = await apiClient.post<BulkPostResult>(
    "/vouchers/bulk-post",
    { voucherIds },
    // The caller shows the outcome per voucher.
    { silent: true },
  );
  return data;
};

export const getVoucher = async (voucherId: string): Promise<Voucher> => {
  const { data } = await apiClient.get<Voucher>(`/vouchers/${voucherId}`);
  return data;
};

/** The voucher as an A4 PDF, drawn by the server (DRAFT / CANCELLED stamped). */
export const getVoucherPdf = async (voucherId: string): Promise<Blob> => {
  const { data } = await apiClient.get<Blob>(`/vouchers/${voucherId}/pdf`, {
    responseType: "blob",
  });
  return data;
};
