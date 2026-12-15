import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { CalendarDate } from "../../interface/period.ts";
import type {
  NextVoucherNumberParams,
  Voucher,
  VoucherInput,
  VoucherListParams,
  VoucherType,
} from "../../interface/voucher.ts";
import { showSuccessToast } from "../../services/api/apiToasts.ts";
import voucherService from "../../services/voucher.service.ts";
import { queryKeys } from "./queryKeys.ts";

// another user can save at any time, so a preview is never trusted from cache
const nextNumberQuery = (
  params: NextVoucherNumberParams,
  enabled: boolean,
) => ({
  queryKey: queryKeys.nextVoucherNumber(params),
  queryFn: () => voucherService.previewNextNumber(params),
  enabled,
  staleTime: 0,
  refetchOnWindowFocus: true,
});

export const useNextVoucherNumberQuery = (
  type: VoucherType,
  date: CalendarDate,
  enabled = true,
) => useQuery(nextNumberQuery({ type, date }, enabled));

// same order as the types passed in
export const useNextVoucherNumbersQueries = (
  types: VoucherType[],
  date: CalendarDate,
  enabled = true,
) =>
  useQueries({
    queries: types.map((type) => nextNumberQuery({ type, date }, enabled)),
  });

export const useVoucherQuery = (voucherId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.voucher(voucherId ?? ""),
    queryFn: () => voucherService.getVoucher(voucherId as string),
    enabled: Boolean(voucherId),
  });

// the server's totals, ledger rows and period/credit-limit checks for what's typed so far
// idle while input is null
export const useVoucherPreviewQuery = (input: VoucherInput | null) =>
  useQuery({
    queryKey: queryKeys.voucherPreview(input as VoucherInput),
    queryFn: () => voucherService.previewVoucher(input as VoucherInput),
    enabled: input !== null,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

// a saved voucher uses a number and changes balances, so lists, previews, the invoices a
// receipt settles and open statements reload; the voucher itself is set from the response
const useRefreshAfter = () => {
  const queryClient = useQueryClient();
  return (
    voucherId: string | null,
    ledgerChanged: boolean,
    { deleted = false } = {},
  ) => {
    if (ledgerChanged) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ledgers });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports });
    }
    return queryClient.invalidateQueries({
      queryKey: queryKeys.vouchers,
      // own detail was just set from the response, and a deleted one's would only 404
      predicate: (query) =>
        query.queryKey[2] !== voucherId ||
        (query.queryKey[1] !== "detail" &&
          !(deleted && query.queryKey[1] === "history")),
    });
  };
};

const useAfterSave = (message?: (voucher: Voucher) => string) => {
  const queryClient = useQueryClient();
  const refresh = useRefreshAfter();
  return (voucher: Voucher) => {
    if (voucher.id)
      queryClient.setQueryData(queryKeys.voucher(voucher.id), voucher);
    showSuccessToast(
      message?.(voucher) ??
        (voucher.number
          ? `${voucher.number} posted`
          : `${voucher.typeName} saved as a draft`),
    );
    return refresh(voucher.id, voucher.status !== "draft");
  };
};

export const useVoucherListQuery = (
  params: VoucherListParams,
  enabled = true,
) =>
  useQuery({
    queryKey: queryKeys.voucherList(params),
    queryFn: () => voucherService.listVouchers(params),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useCreateVoucherMutation = () => {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (input: VoucherInput) => voucherService.createVoucher(input),
    onSuccess: afterSave,
  });
};

export const useUpdateVoucherMutation = () => {
  const afterSave = useAfterSave((voucher) =>
    voucher.status === "draft"
      ? "Draft saved"
      : `${voucher.number} saved (version ${voucher.version})`,
  );
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: VoucherInput }) =>
      voucherService.updateVoucher(id, input),
    onSuccess: afterSave,
  });
};

export const usePostVoucherMutation = () => {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: ({ id, version }: { id: string; version?: number }) =>
      voucherService.postVoucher(id, version),
    onSuccess: afterSave,
  });
};

export const useCancelVoucherMutation = () => {
  const afterSave = useAfterSave((voucher) => `${voucher.number} cancelled`);
  return useMutation({
    mutationFn: ({
      id,
      reason,
      version,
    }: {
      id: string;
      reason: string;
      version?: number;
    }) => voucherService.cancelVoucher(id, { reason, version }),
    onSuccess: afterSave,
  });
};

export const useCopyVoucherMutation = () => {
  const afterSave = useAfterSave(
    (voucher) => `Copied as a new draft ${voucher.typeName.toLowerCase()}`,
  );
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date?: string }) =>
      voucherService.copyVoucher(id, date),
    onSuccess: afterSave,
  });
};

export const useDeleteVoucherMutation = () => {
  const queryClient = useQueryClient();
  const refresh = useRefreshAfter();
  return useMutation({
    mutationFn: (voucherId: string) => voucherService.deleteVoucher(voucherId),
    onSuccess: (_, voucherId) => {
      // stale, not removed: removing makes the page still showing it refetch (a 404) before it
      // navigates away; opened again later, it refetches and says not found
      for (const queryKey of [
        queryKeys.voucher(voucherId),
        queryKeys.voucherHistory(voucherId),
      ]) {
        void queryClient.invalidateQueries({ queryKey, refetchType: "none" });
      }
      showSuccessToast("Draft deleted");
      return refresh(voucherId, false, { deleted: true });
    },
  });
};

// each draft is posted on its own, the caller reports which failed and why
export const useBulkPostMutation = () => {
  const refresh = useRefreshAfter();
  return useMutation({
    mutationFn: (voucherIds: string[]) =>
      voucherService.bulkPostVouchers(voucherIds),
    onSuccess: (result) => refresh(null, result.posted > 0),
  });
};

// the caller opens or saves the PDF
export const useVoucherPdfMutation = () =>
  useMutation({
    mutationFn: (voucherId: string) => voucherService.getVoucherPdf(voucherId),
  });
