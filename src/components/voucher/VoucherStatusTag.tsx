import { Tag } from "antd";
import type { FC } from "react";
import type {
  PaymentStatus,
  VoucherStatus,
} from "../../interface/voucher.ts";

const STATUS: Record<VoucherStatus, { label: string; color: string }> = {
  draft: { label: "Draft", color: "warning" },
  posted: { label: "Posted", color: "success" },
  cancelled: { label: "Cancelled", color: "default" },
};

const PAYMENT: Record<PaymentStatus, { label: string; color: string }> = {
  unpaid: { label: "Unpaid", color: "red" },
  partly_paid: { label: "Partly paid", color: "gold" },
  paid: { label: "Paid", color: "green" },
};

/** Draft, Posted or Cancelled. */
export const VoucherStatusTag: FC<{
  status: VoucherStatus;
  className?: string;
}> = ({ status, className }) => (
  <Tag color={STATUS[status].color} className={className}>
    {STATUS[status].label}
  </Tag>
);

/** Unpaid, Partly paid or Paid: posted invoices only. */
export const PaymentStatusTag: FC<{ status: PaymentStatus }> = ({ status }) => (
  <Tag variant="outlined" color={PAYMENT[status].color}>
    {PAYMENT[status].label}
  </Tag>
);
