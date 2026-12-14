import type { PermissionKey } from "../../interface/auth.ts";
import type { VoucherStatus } from "../../interface/voucher.ts";

export interface VoucherActions {
  edit: boolean;
  post: boolean;
  cancel: boolean;
  delete: boolean;
  copy: boolean;
}

/**
 * What can be done to a voucher, from its status and the user's permissions; the
 * same rules the server enforces. Drafts are edited with voucher.create, posted
 * vouchers only with voucher.edit; posted vouchers are cancelled, never deleted.
 */
export const voucherActions = (
  status: VoucherStatus,
  can: (permission: PermissionKey) => boolean,
): VoucherActions => ({
  edit:
    (status === "draft" && can("voucher.create")) ||
    (status === "posted" && can("voucher.edit")),
  post: status === "draft" && can("voucher.post"),
  cancel: status === "posted" && can("voucher.cancel"),
  delete: status === "draft" && can("voucher.delete"),
  copy: can("voucher.create"),
});
