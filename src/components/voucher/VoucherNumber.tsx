import { Tag, Typography } from "antd";
import type { FC } from "react";
import "./VoucherNumber.scss";

interface VoucherNumberProps {
  /** As the server gave it; null for a draft, which gets its number when posted. */
  number: string | null;
  /** A preview of the next number: shown muted, not copyable. */
  preview?: boolean;
  size?: "default" | "large";
  className?: string;
}

/**
 * A voucher number such as DXB-SI-2026-00001. Always text, never an input: the
 * server assigns numbers and nobody can type or change one.
 */
const VoucherNumber: FC<VoucherNumberProps> = ({
  number,
  preview = false,
  size = "default",
  className,
}) => {
  const classes = ["voucher-number", `voucher-number-${size}`, className]
    .filter(Boolean)
    .join(" ");

  if (number === null) {
    return (
      <Typography.Text
        type="secondary"
        className={`${classes} voucher-number-draft`}
      >
        Draft · no number yet
      </Typography.Text>
    );
  }

  return (
    <span className={classes}>
      <Typography.Text
        className="voucher-number-value"
        type={preview ? "secondary" : undefined}
        copyable={preview ? false : { tooltips: ["Copy number", "Copied"] }}
      >
        {number}
      </Typography.Text>
      {preview && (
        <Tag variant="filled" className="voucher-number-tag">
          Preview
        </Tag>
      )}
    </span>
  );
};

export default VoucherNumber;
