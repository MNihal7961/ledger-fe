import { LockOutlined, UnlockOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Form } from "antd";
import type { Dayjs } from "dayjs";
import { useEffect, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { useSetLockDateMutation } from "../../hooks/api/usePeriodApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import type { CalendarDate } from "../../interface/period.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import {
  addDays,
  formatCalendarDate,
  fromDayjs,
  toDayjs,
  todayUtc,
} from "../../utils/calendarDate.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";

interface LockDateFormValues {
  lockDate: Dayjs | null;
}

interface LockDateModalProps {
  open: boolean;
  lockDate: CalendarDate | null;
  onClose: () => void;
}

/** What moving the lock date from `current` to `next` does, in one sentence. */
const describeChange = (current: CalendarDate | null, next: CalendarDate) => {
  if (!current) {
    return {
      type: "info" as const,
      text: `Vouchers dated ${formatCalendarDate(next)} or earlier will be locked.`,
    };
  }
  if (next > current) {
    return {
      type: "info" as const,
      text: `Also locks ${formatCalendarDate(addDays(current, 1))} to ${formatCalendarDate(next)}.`,
    };
  }
  return {
    type: "warning" as const,
    text: `Reopens ${formatCalendarDate(addDays(next, 1))} to ${formatCalendarDate(current)}: vouchers in those days can be posted and edited again.`,
  };
};

/**
 * Sets the company's lock date. Vouchers dated on or before it can't be posted,
 * edited or cancelled. It can't be in the future (the server's calendar is UTC).
 */
const LockDateModal: FC<LockDateModalProps> = ({ open, lockDate, onClose }) => {
  const [form] = Form.useForm<LockDateFormValues>();
  const save = useSetLockDateMutation();
  const confirm = useConfirmDialog();
  const picked = Form.useWatch("lockDate", form);
  const pickedDate = picked ? fromDayjs(picked) : null;
  const change =
    pickedDate && pickedDate !== lockDate
      ? describeChange(lockDate, pickedDate)
      : null;
  const today = todayUtc();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ lockDate: lockDate ? toDayjs(lockDate) : null });
  }, [open, lockDate, form]);

  const submit = async (next: CalendarDate | null) => {
    try {
      if (next !== lockDate) await save.mutateAsync(next);
      onClose();
    } catch (err) {
      if (err instanceof ApiError)
        applyFieldErrors(form, err.fields, ["lockDate"]);
    }
  };

  const confirmRemove = () =>
    confirm({
      title: "Remove the lock date?",
      content:
        "Every date in an open financial year can be posted, edited and cancelled again, including periods already reported.",
      icon: <UnlockOutlined />,
      tone: "danger",
      okText: "Remove",
      onOk: () => submit(null),
    });

  const handleOk = async () => {
    let values: LockDateFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }
    if (values.lockDate) await submit(fromDayjs(values.lockDate));
  };

  return (
    <FormModal
      open={open}
      icon={<LockOutlined />}
      title={lockDate ? "Change the lock date" : "Set a lock date"}
      description="Vouchers dated on or before the lock date can't be posted, edited or cancelled."
      okText="Save lock date"
      saving={save.isPending}
      onOk={handleOk}
      onCancel={onClose}
      width={480}
    >
      <Form
        form={form}
        name="lockDate"
        layout="vertical"
        disabled={save.isPending}
      >
        <Form.Item
          name="lockDate"
          label="Lock the books up to and including"
          rules={[{ required: true, message: "Pick a date" }]}
          extra="Usually the last day of a period whose figures are final, like a filed VAT quarter."
        >
          <DatePicker
            className="financial-years-picker"
            disabledDate={(day) => fromDayjs(day) > today}
          />
        </Form.Item>

        {change && (
          <Alert
            type={change.type}
            showIcon
            title={change.text}
            className="lock-date-change"
          />
        )}

        {lockDate && (
          <div className="lock-date-remove">
            <Button
              type="link"
              danger
              size="small"
              onClick={confirmRemove}
              disabled={save.isPending}
            >
              Remove the lock date
            </Button>
          </div>
        )}
      </Form>
    </FormModal>
  );
};

export default LockDateModal;
