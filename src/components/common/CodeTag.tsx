import { Tag } from "antd";
import type { FC } from "react";
import "./CodeTag.scss";

const CodeTag: FC<{ code: string }> = ({ code }) => (
  <Tag variant="filled" className="code-tag">
    {code}
  </Tag>
);

export default CodeTag;
