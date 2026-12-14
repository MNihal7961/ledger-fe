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
  VoucherType,
} from "../../interface/voucher.ts";
import { showSuccessToast } from "../../services/api/apiToasts.ts";
import * as voucherService from "../../services/voucher.service.ts";
import { queryKeys } from "./queryKeys.ts";

// Another user can save at any time, so a preview is never trusted from cache.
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

/** The number the next saved voucher of `type`, dated `date`, would get. */
export const useNextVoucherNumberQuery = (
  type: VoucherType,
  date: CalendarDate,
  enabled = true,
) => useQuery(nextNumberQuery({ type, date }, enabled));

/** Previews for several types at once, in the same order. */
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

/**
 * The server's calculation of what's typed so far: totals, the ledger rows posting
 * would write, the period and credit-limit checks. Idle while `input` is null.
 */
export const useVoucherPreviewQuery = (input: VoucherInput | null) =>
  useQuery({
    queryKey: queryKeys.voucherPreview(input as VoucherInput),
    queryFn: () => voucherService.previewVoucher(input as VoucherInput),
    enabled: input !== null,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

// A saved voucher uses a number and changes balances: reload previews and lists.
const useAfterSave = () => {
  const queryClient = useQueryClient();
  return (voucher: Voucher) => {
    if (voucher.id)
      queryClient.setQueryData(queryKeys.voucher(voucher.id), voucher);
    showSuccessToast(
      voucher.number
        ? `${voucher.number} posted`
        : `${voucher.typeName} saved as a draft`,
    );
    // Posting writes ledger rows, so open statements are out of date too.
    if (voucher.number) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.ledgers });
    }
    return queryClient.invalidateQueries({
      queryKey: queryKeys.vouchers,
      predicate: (query) => query.queryKey[1] !== "detail",
    });
  };
};

export const useCreateVoucherMutation = () => {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (input: VoucherInput) => voucherService.createVoucher(input),
    onSuccess: afterSave,
  });
};

export const usePostVoucherMutation = () => {
  const afterSave = useAfterSave();
  return useMutation({
    mutationFn: (voucherId: string) => voucherService.postVoucher(voucherId),
    onSuccess: afterSave,
  });
};
