import { Tag } from "antd";
import type { FC } from "react";
import "./StatusTag.scss";

/** Green "Active" or grey "Inactive", for anything with an isActive flag. */
const StatusTag: FC<{ active: boolean }> = ({ active }) => (
  <Tag
    color={active ? "success" : "default"}
    className="status-tag status-badge"
  >
    {active ? "Active" : "Inactive"}
  </Tag>
);

export default StatusTag;
