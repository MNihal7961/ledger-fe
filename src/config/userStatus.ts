import type { UserStatus } from "../interface/user.ts";

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  suspended: "Suspended",
};

/** Every status, for selects and filters. */
export const USER_STATUS_OPTIONS = (
  Object.keys(USER_STATUS_LABELS) as UserStatus[]
).map((status) => ({ value: status, label: USER_STATUS_LABELS[status] }));
