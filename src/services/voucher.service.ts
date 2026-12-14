import type {
  NextVoucherNumber,
  NextVoucherNumberParams,
} from "../interface/voucher.ts";
import { apiClient } from "./api/apiClient.ts";

// The server numbers every voucher; the client only previews and shows numbers.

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
