import { Tag } from "antd";
import type { FC } from "react";
import { USER_STATUS_LABELS } from "../../config/userStatus.ts";
import type { UserStatus } from "../../interface/user.ts";

const COLORS: Record<UserStatus, string> = {
  active: "success",
  inactive: "default",
  suspended: "error",
};

/** A user's account status: green Active, grey Inactive, red Suspended. */
const UserStatusTag: FC<{ status: UserStatus; className?: string }> = ({
  status,
  className = "status-tag",
}) => (
  <Tag color={COLORS[status]} className={className}>
    {USER_STATUS_LABELS[status]}
  </Tag>
);

export default UserStatusTag;
