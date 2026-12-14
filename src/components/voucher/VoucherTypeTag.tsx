import { Tag } from "antd";
import type { FC } from "react";
import { voucherType } from "../../config/voucherTypes.tsx";
import type { VoucherType } from "../../interface/voucher.ts";
import "../common/CodeTag.scss";

/** "SI · Sales invoice"; just "SI" when `short`. */
const VoucherTypeTag: FC<{ type: VoucherType; short?: boolean }> = ({
  type,
  short = false,
}) => {
  const { code, name } = voucherType(type);
  return (
    <Tag variant="filled" className="code-tag">
      {short ? code : `${code} · ${name}`}
    </Tag>
  );
};

export default VoucherTypeTag;
