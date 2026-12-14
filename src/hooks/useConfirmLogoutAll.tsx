import { LogoutOutlined } from "@ant-design/icons";
import { useLogoutAllMutation } from "./api/useAuthApi.ts";
import { useConfirmDialog } from "./useConfirmDialog.tsx";

/** Returns a function that asks "Log out of all devices?" and does it on OK. */
export const useConfirmLogoutAll = () => {
  const confirm = useConfirmDialog();
  const logoutAll = useLogoutAllMutation();

  return () => {
    confirm({
      tone: "danger",
      icon: <LogoutOutlined />,
      title: "Log out of all devices?",
      content: "You will be logged out everywhere, including this browser.",
      okText: "Log out everywhere",
      // Returning the promise keeps the OK button loading until it finishes. On error
      // apiClient already showed a toast, so just close the dialog.
      onOk: () => logoutAll.mutateAsync().catch(() => undefined),
    });
  };
};
