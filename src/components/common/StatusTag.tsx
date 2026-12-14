import { Tag } from "antd";
import type { FC } from "react";

/** Green "Active" or grey "Inactive", for anything with an isActive flag. */
const StatusTag: FC<{ active: boolean }> = ({ active }) => (
  <Tag color={active ? "success" : "default"} className="status-tag">
    {active ? "Active" : "Inactive"}
  </Tag>
);

export default StatusTag;
