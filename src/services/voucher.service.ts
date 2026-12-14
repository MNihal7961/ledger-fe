import type {
  NextVoucherNumber,
  NextVoucherNumberParams,
  Voucher,
  VoucherInput,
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

export const postVoucher = async (voucherId: string): Promise<Voucher> => {
  const { data } = await apiClient.post<Voucher>(`/vouchers/${voucherId}/post`);
  return data;
};

export const getVoucher = async (voucherId: string): Promise<Voucher> => {
  const { data } = await apiClient.get<Voucher>(`/vouchers/${voucherId}`);
  return data;
};
