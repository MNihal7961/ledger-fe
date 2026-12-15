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

// the server numbers, calculates and posts every voucher; the client sends only what was typed
class VoucherService {
  // silent: a missing financial year is shown in place, not as a toast
  async previewNextNumber(params: NextVoucherNumberParams) {
    const response = await apiClient.get<NextVoucherNumber>(
      "/vouchers/next-number",
      { params, silent: true },
    );
    return response.data;
  }

  // calculates the voucher and its ledger rows without saving
  async previewVoucher(input: VoucherInput) {
    const response = await apiClient.post<VoucherPreview>(
      "/vouchers/preview",
      input,
      { silent: true },
    );
    return response.data;
  }

  async createVoucher(input: VoucherInput) {
    const response = await apiClient.post<Voucher>("/vouchers", input);
    return response.data;
  }

  async postVoucher(voucherId: string, version?: number) {
    const response = await apiClient.post<Voucher>(
      `/vouchers/${voucherId}/post`,
      version === undefined ? {} : { version },
    );
    return response.data;
  }

  async listVouchers(params: VoucherListParams) {
    const response = await apiClient.get<VoucherListResponse>("/vouchers", {
      params,
    });
    return response.data;
  }

  // same body as create, plus the version that was loaded
  async updateVoucher(voucherId: string, input: VoucherInput) {
    const response = await apiClient.put<Voucher>(
      `/vouchers/${voucherId}`,
      input,
    );
    return response.data;
  }

  async cancelVoucher(
    voucherId: string,
    body: { reason: string; version?: number },
  ) {
    const response = await apiClient.post<Voucher>(
      `/vouchers/${voucherId}/cancel`,
      body,
    );
    return response.data;
  }

  // drafts only
  async deleteVoucher(voucherId: string) {
    await apiClient.delete(`/vouchers/${voucherId}`);
  }

  // a new draft with the same party and lines, dated today unless a date is given
  async copyVoucher(voucherId: string, date?: string) {
    const response = await apiClient.post<Voucher>(
      `/vouchers/${voucherId}/copy`,
      date ? { date } : {},
    );
    return response.data;
  }

  // each draft is posted on its own, so one failure doesn't stop the rest;
  // silent because the caller shows the outcome per voucher
  async bulkPostVouchers(voucherIds: string[]) {
    const response = await apiClient.post<BulkPostResult>(
      "/vouchers/bulk-post",
      { voucherIds },
      { silent: true },
    );
    return response.data;
  }

  async getVoucher(voucherId: string) {
    const response = await apiClient.get<Voucher>(`/vouchers/${voucherId}`);
    return response.data;
  }

  // an A4 PDF drawn by the server, with DRAFT / CANCELLED stamped on it
  async getVoucherPdf(voucherId: string) {
    const response = await apiClient.get<Blob>(`/vouchers/${voucherId}/pdf`, {
      responseType: "blob",
    });
    return response.data;
  }
}

const voucherService = new VoucherService();

export default voucherService;
