import { Tag, Typography } from "antd";
import type { FC } from "react";
import "./VoucherNumber.scss";

interface VoucherNumberProps {
  // null for a draft, which gets its number when posted
  number: string | null;
  // a preview of the next number, shown muted and not copyable
  preview?: boolean;
  // on by default for saved numbers, off inside links
  copyable?: boolean;
  size?: "default" | "large";
  className?: string;
}

// always text, never an input: the server assigns numbers and nobody can change one
const VoucherNumber: FC<VoucherNumberProps> = ({
  number,
  preview = false,
  copyable = !preview,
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
        copyable={copyable ? { tooltips: ["Copy number", "Copied"] } : false}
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
