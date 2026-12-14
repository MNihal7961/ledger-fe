import { useQueries, useQuery } from "@tanstack/react-query";
import type { CalendarDate } from "../../interface/period.ts";
import type {
  NextVoucherNumberParams,
  VoucherType,
} from "../../interface/voucher.ts";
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
