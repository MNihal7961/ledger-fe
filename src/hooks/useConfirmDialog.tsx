import { App } from "antd";
import type { ReactNode } from "react";
import "./useConfirmDialog.scss";

export type ConfirmTone = "danger" | "warning" | "primary";

export interface ConfirmDialogOptions {
  title: ReactNode;
  content?: ReactNode;
  /** Icon shown in the tinted tile; pick one that names the action. */
  icon: ReactNode;
  tone?: ConfirmTone;
  okText?: string;
  cancelText?: string;
  /** Return a promise to keep the OK button loading until it settles. */
  onOk?: () => unknown;
}

/**
 * Every confirm dialog in the app goes through here, so they all look the same:
 * centred, with our own icon tile instead of antd's default warning icon.
 */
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
