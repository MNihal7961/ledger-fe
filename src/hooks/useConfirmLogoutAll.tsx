import { LogoutOutlined } from "@ant-design/icons";
import { useLogoutAllMutation } from "./api/useAuthApi.ts";
import { useConfirmDialog } from "./useConfirmDialog.tsx";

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
      // the promise keeps OK loading; on error apiClient already showed a toast, so just close
      onOk: () => logoutAll.mutateAsync().catch(() => undefined),
    });
  };
};
