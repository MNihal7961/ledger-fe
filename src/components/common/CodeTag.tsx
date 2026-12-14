import { Tag } from "antd";
import type { FC } from "react";
import "./CodeTag.scss";

/** A record's short code (DEMO, 1000, VAT5) in a monospace tag. */
const CodeTag: FC<{ code: string }> = ({ code }) => (
  <Tag variant="filled" className="code-tag">
    {code}
  </Tag>
);

export default CodeTag;
