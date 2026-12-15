import type { PermissionKey } from "../../interface/auth.ts";
import type { UserRef, VoucherStatus } from "../../interface/voucher.ts";

export interface VoucherActions {
  edit: boolean;
  post: boolean;
  cancel: boolean;
  delete: boolean;
  copy: boolean;
  /** Maker–checker: you could post, but this draft is yours, so someone else must. */
  selfApproval: boolean;
}

export interface ApprovalContext {
  /** The company requires a second user to post drafts. */
  makerChecker: boolean;
  /** The current user created or last edited the draft. */
  ownDraft: boolean;
}

/**
 * What can be done to a voucher, from its status and the user's permissions; the
 * same rules the server enforces. Drafts are edited with voucher.create, posted
 * vouchers only with voucher.edit; posted vouchers are cancelled, never deleted.
 * Under maker–checker nobody posts a draft they created or last edited.
 */
export const voucherActions = (
  status: VoucherStatus,
  can: (permission: PermissionKey) => boolean,
  approval: ApprovalContext = { makerChecker: false, ownDraft: false },
): VoucherActions => {
  const mayPost = status === "draft" && can("voucher.post");
  const selfApproval = mayPost && approval.makerChecker && approval.ownDraft;
  return {
    edit:
      (status === "draft" && can("voucher.create")) ||
      (status === "posted" && can("voucher.edit")),
    post: mayPost && !selfApproval,
    cancel: status === "posted" && can("voucher.cancel"),
    delete: status === "draft" && can("voucher.delete"),
    copy: can("voucher.create"),
    selfApproval,
  };
};

/** The server's rule: the creator and the last editor are both makers. */
export const isOwnDraft = (
  voucher: { createdBy: UserRef | null; updatedBy: UserRef | null },
  userId: string | undefined,
): boolean =>
  Boolean(userId) &&
  (voucher.createdBy?.id === userId || voucher.updatedBy?.id === userId);
