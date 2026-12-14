import { CalendarOutlined, EditOutlined } from "@ant-design/icons";
import { DatePicker, Form, Input } from "antd";
import type { Dayjs } from "dayjs";
import { useEffect, useRef, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { toUpperCase } from "../../config/masters.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import {
  useCreateFinancialYearMutation,
  useUpdateFinancialYearMutation,
} from "../../hooks/api/usePeriodApi.ts";
import type { FinancialYear } from "../../interface/period.ts";
import { ApiError } from "../../services/api/ApiError.ts";
import { daysBetween, fromDayjs, toDayjs } from "../../utils/calendarDate.ts";
import {
  suggestNextYear,
  suggestYearCode,
} from "../../utils/financialYears.ts";
import { applyFieldErrors, validateForm } from "../../utils/formErrors.ts";

interface YearFormValues {
  code: string;
  name: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
}

const FIELDS = ["code", "name", "startDate", "endDate"] as const;
// The server's limit: 548 days, so a first or changed year can run up to 18 months.
const MAX_DAYS = 548;

interface FinancialYearFormModalProps {
  open: boolean;
  /** The year to rename; null to add one. */
  year: FinancialYear | null;
  /** Existing years, to suggest the next one. */
  years: FinancialYear[];
  onClose: () => void;
}

/** Add a financial year, or rename one. Code and dates never change once saved. */
const FinancialYearFormModal: FC<FinancialYearFormModalProps> = ({
  open,
  year,
  years,
  onClose,
}) => {
  const [form] = Form.useForm<YearFormValues>();
  const create = useCreateFinancialYearMutation();
  const update = useUpdateFinancialYearMutation();
  const saving = create.isPending || update.isPending;
  // Once the code is typed by hand, date changes stop suggesting one.
  const codeEdited = useRef(false);

  useEffect(() => {
    if (!open) return;
    codeEdited.current = false;
    form.resetFields();
    const values = year ?? suggestNextYear(years);
    form.setFieldsValue({
      code: values.code,
      name: year?.name ?? "",
      startDate: toDayjs(values.startDate),
      endDate: toDayjs(values.endDate),
    });
    // Only on open: a refetch of `years` mustn't wipe what's being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, year, form]);

  // While the code is still the suggested one, keep it in step with the dates.
  const handleValuesChange = (
    changed: Partial<YearFormValues>,
    all: YearFormValues,
  ) => {
    if ("code" in changed) codeEdited.current = true;
    if (year || codeEdited.current) return;
    if (!("startDate" in changed || "endDate" in changed)) return;
    if (all.startDate && all.endDate) {
      form.setFieldValue(
        "code",
        suggestYearCode(fromDayjs(all.startDate), fromDayjs(all.endDate)),
      );
    }
  };

  const handleOk = async () => {
    let values: YearFormValues;
    try {
      values = await validateForm(form);
    } catch {
      return;
    }

    try {
      const name = values.name.trim();
      if (year) {
        if (name && name !== year.name) {
          await update.mutateAsync({ id: year.id, input: { name } });
        }
      } else if (values.startDate && values.endDate) {
        await create.mutateAsync({
          code: values.code,
          name: name || undefined,
          startDate: fromDayjs(values.startDate),
          endDate: fromDayjs(values.endDate),
        });
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) applyFieldErrors(form, err.fields, FIELDS);
    }
  };

  const code = Form.useWatch("code", form);
  const branchCode = useBranch().activeBranch?.code ?? "DXB";

  return (
    <FormModal
      open={open}
      icon={year ? <EditOutlined /> : <CalendarOutlined />}
      title={year ? `Edit ${year.name}` : "New financial year"}
      description={
        year
          ? "Only the name can change: voucher numbers and reports depend on the code and dates."
          : "Code and dates can't be changed later. Years can't overlap."
      }
      okText={year ? "Save changes" : "Create year"}
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={520}
    >
      <Form
        form={form}
        name="financialYear"
        layout="vertical"
        requiredMark="optional"
        disabled={saving}
        onValuesChange={handleValuesChange}
      >
        <div className="form-modal-grid">
          <Form.Item
            name="startDate"
            label="Starts on"
            rules={[{ required: true, message: "Pick the first day" }]}
          >
            <DatePicker className="financial-years-picker" disabled={!!year} />
          </Form.Item>

          <Form.Item
            name="endDate"
            label="Ends on"
            dependencies={["startDate"]}
            rules={[
              { required: true, message: "Pick the last day" },
              ({ getFieldValue }) => ({
                validator: (_, end: Dayjs | null) => {
                  const start: Dayjs | null = getFieldValue("startDate");
                  if (!start || !end || year) return Promise.resolve();
                  const days = daysBetween(fromDayjs(start), fromDayjs(end));
                  if (days <= 0) {
                    return Promise.reject(
                      new Error("Must be after the start date"),
                    );
                  }
                  if (days >= MAX_DAYS) {
                    return Promise.reject(
                      new Error("A year can't be longer than 18 months"),
                    );
                  }
                  return Promise.resolve();
                },
              }),
            ]}
          >
            <DatePicker className="financial-years-picker" disabled={!!year} />
          </Form.Item>

          <Form.Item
            name="code"
            label="Code"
            normalize={toUpperCase}
            extra={
              code
                ? `Voucher numbers look like ${branchCode}-SI-${code}-00001`
                : undefined
            }
            rules={[
              { required: true, whitespace: true, message: "Enter a code" },
              {
                pattern: /^[0-9A-Z][0-9A-Z-]{1,8}$/,
                message: "2–9 letters, digits or dashes, e.g. 2026",
              },
            ]}
          >
            <Input placeholder="2026" maxLength={9} disabled={!!year} />
          </Form.Item>

          <Form.Item
            name="name"
            label="Name"
            rules={[
              ...(year
                ? [
                    {
                      required: true,
                      whitespace: true,
                      message: "Enter a name",
                    },
                  ]
                : []),
              { max: 50, message: "At most 50 characters" },
            ]}
          >
            <Input placeholder={code ? `FY ${code}` : "FY 2026"} />
          </Form.Item>
        </div>
      </Form>
    </FormModal>
  );
};

export default FinancialYearFormModal;
