import { Modal, Typography } from "antd";
import type { FC, ReactNode } from "react";
import "./FormModal.scss";

export type FormModalTone = "primary" | "danger";

interface FormModalProps {
  open: boolean;
  title: string;
  description?: string;
  /** Shown in a tinted tile beside the title, instead of a plain heading. */
  icon: ReactNode;
  tone?: FormModalTone;
  okText: string;
  /** Keeps the OK button spinning and blocks a second submit while saving. */
  saving?: boolean;
  onOk: () => void;
  onCancel: () => void;
  width?: number;
  children: ReactNode;
}

/**
 * Dialog around a form: our own header with an icon tile, the fields, then
 * Cancel / OK. Centred like every modal (ConfigProvider). Clicking outside
 * doesn't close it, so typed values aren't lost by accident. The content stays
 * mounted (forceRender), so the parent's Form instance is always connected; the
 * parent resets the fields each time it opens.
 */
const FormModal: FC<FormModalProps> = ({
  open,
  title,
  description,
  icon,
  tone = "primary",
  okText,
  saving = false,
  onOk,
  onCancel,
  width = 560,
  children,
}) => (
  <Modal
    open={open}
    width={width}
    className="form-modal"
    title={
      <div className="form-modal-header">
        <div
          className={`form-modal-icon form-modal-icon-${tone}`}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="form-modal-heading">
          <Typography.Title level={5} className="form-modal-title">
            {title}
          </Typography.Title>
          {description && (
            <Typography.Text type="secondary" className="form-modal-description">
              {description}
            </Typography.Text>
          )}
        </div>
      </div>
    }
    okText={okText}
    okButtonProps={{ loading: saving, danger: tone === "danger" }}
    cancelButtonProps={{ disabled: saving }}
    onOk={onOk}
    onCancel={saving ? undefined : onCancel}
    closable={!saving}
    mask={{ closable: false }}
    forceRender
  >
    {children}
  </Modal>
);

export default FormModal;
