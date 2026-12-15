import type { PermissionKey } from "../../interface/auth.ts";
import type { UserRef, VoucherStatus } from "../../interface/voucher.ts";

export interface VoucherActions {
  edit: boolean;
  post: boolean;
  cancel: boolean;
  delete: boolean;
  copy: boolean;
  // maker–checker: you could post, but the draft is yours so someone else must
  selfApproval: boolean;
}

export interface ApprovalContext {
  // the company wants a second user to post drafts
  makerChecker: boolean;
  // the current user created or last edited the draft
  ownDraft: boolean;
}

// same rules the server enforces: drafts are edited with voucher.create, posted
// vouchers only with voucher.edit, and posted ones are cancelled, never deleted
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

// server rule: the creator and the last editor both count as makers
export const isOwnDraft = (
  voucher: { createdBy: UserRef | null; updatedBy: UserRef | null },
  userId: string | undefined,
): boolean =>
  Boolean(userId) &&
  (voucher.createdBy?.id === userId || voucher.updatedBy?.id === userId);
