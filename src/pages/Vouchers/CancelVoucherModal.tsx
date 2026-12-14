import { StopOutlined } from "@ant-design/icons";
import { Alert, Form, Input, Typography } from "antd";
import { useEffect, useState, type FC } from "react";
import { Link } from "react-router";
import FormModal from "../../components/common/FormModal.tsx";
import { voucherType } from "../../config/voucherTypes.tsx";
import { useCancelVoucherMutation } from "../../hooks/api/useVoucherApi.ts";
import type { Voucher } from "../../interface/voucher.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { validateForm } from "../../utils/formErrors.ts";
import { readableMessage } from "../../utils/readableMessage.ts";

interface CancelVoucherModalProps {
  voucher: Voucher;
  open: boolean;
  onClose: () => void;
}

/**
 * Asks why, then cancels a posted voucher: the server adds an opposite row for each
 * ledger row, so the balances return to what they were. The number stays used.
 */
const CancelVoucherModal: FC<CancelVoucherModalProps> = ({
  voucher,
  open,
  onClose,
}) => {
  const [form] = Form.useForm<{ reason: string }>();
  const cancel = useCancelVoucherMutation();
  const [refusal, setRefusal] = useState<string | null>(null);
  const payments = voucher.settlement?.payments ?? [];
  const paymentType = voucher.type === "PI" ? "PV" : "RV";

  // A blank reason each time it opens.
  useEffect(() => {
    if (open) form.resetFields();
  }, [open, form]);

  const close = () => {
    setRefusal(null);
    onClose();
  };

  const handleOk = async () => {
    if (!voucher.id) return;
    let reason: string;
    try {
      ({ reason } = await validateForm(form));
    } catch {
      return;
    }
    setRefusal(null);
    try {
      await cancel.mutateAsync({
        id: voucher.id,
        reason: reason.trim(),
        version: voucher.version,
      });
      close();
    } catch (err) {
      // Refusals stay in the dialog too, so the reason typed isn't lost.
      if (err instanceof ApiError && err.status === 409) {
        setRefusal(readableMessage(err.message));
      }
    }
  };

  return (
    <FormModal
      open={open}
      icon={<StopOutlined />}
      tone="danger"
      title={`Cancel ${voucher.number}?`}
      description="An opposite entry is added for each ledger row, so the balances go back to what they were. The voucher and its number stay on record."
      okText="Cancel voucher"
      saving={cancel.isPending}
      onOk={handleOk}
      onCancel={close}
      width={500}
    >
      <Form
        form={form}
        name="cancelVoucher"
        layout="vertical"
        disabled={cancel.isPending}
        className="cancel-voucher-form"
      >
        {payments.length > 0 && (
          <Alert
            type="warning"
            showIcon
            className="cancel-voucher-alert"
            title="Payments are linked to this invoice"
            description={
              <>
                Unlink them first: edit or cancel{" "}
                {payments.map((payment, index) => (
                  <span key={payment.id}>
                    {index > 0 && ", "}
                    <Link
                      to={`${voucherType(paymentType).path}/${payment.id}`}
                      onClick={close}
                    >
                      {payment.number}
                    </Link>
                  </span>
                ))}
                .
              </>
            }
          />
        )}
        {refusal && (
          <Alert
            type="error"
            showIcon
            className="cancel-voucher-alert"
            title="Not cancelled"
            description={refusal}
          />
        )}
        <Form.Item
          name="reason"
          label="Reason"
          extra={
            <Typography.Text type="secondary">
              Shown on the voucher and on the reversing ledger rows.
            </Typography.Text>
          }
          rules={[
            { required: true, whitespace: true, message: "Say why" },
            { min: 3, message: "At least 3 characters" },
            { max: 500, message: "At most 500 characters" },
          ]}
        >
          <Input.TextArea
            autoSize={{ minRows: 3, maxRows: 6 }}
            maxLength={500}
            showCount
            placeholder="Raised by mistake, duplicate of…, customer returned the order"
          />
        </Form.Item>
      </Form>
    </FormModal>
  );
};

export default CancelVoucherModal;
