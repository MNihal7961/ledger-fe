import { App } from "antd";
import type { ReactNode } from "react";
import "./useConfirmDialog.scss";

export type ConfirmTone = "danger" | "warning" | "primary";

export interface ConfirmDialogOptions {
  title: ReactNode;
  content?: ReactNode;
  // pick one that names the action
  icon: ReactNode;
  tone?: ConfirmTone;
  okText?: string;
  cancelText?: string;
  // return a promise to keep OK loading until it settles
  onOk?: () => unknown;
}

// every confirm dialog goes through here, so they all look the same
export const useConfirmDialog = () => {
  const { modal } = App.useApp();

  return ({
    title,
    content,
    icon,
    tone = "primary",
    okText = "Confirm",
    cancelText = "Cancel",
    onOk,
  }: ConfirmDialogOptions) =>
    modal.confirm({
      centered: true,
      className: "confirm-dialog",
      width: 440,
      icon: (
        <div
          className={`confirm-dialog-icon confirm-dialog-icon-${tone}`}
          aria-hidden="true"
        >
          {icon}
        </div>
      ),
      title,
      content,
      okText,
      cancelText,
      okButtonProps: { danger: tone === "danger" },
      onOk,
    });
};
