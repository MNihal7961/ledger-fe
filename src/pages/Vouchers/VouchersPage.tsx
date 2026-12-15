import { InfoCircleOutlined, RightOutlined } from "@ant-design/icons";
import { Alert, Button, DatePicker, Skeleton, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState, type FC } from "react";
import { Link } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import PeriodStatusAlert from "../../components/period/PeriodStatusAlert.tsx";
import VoucherNumber from "../../components/voucher/VoucherNumber.tsx";
import { VOUCHER_TYPES } from "../../config/voucherTypes.tsx";
import { useBranch } from "../../context/branch/useBranch.ts";
import { useNextVoucherNumbersQueries } from "../../hooks/api/useVoucherApi.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import { PATHS } from "../../routes/paths.ts";
import { formatCalendarDate, fromDayjs } from "../../utils/calendarDate.ts";
import VoucherList from "./list/VoucherList.tsx";
import "./Vouchers.scss";

const TYPE_CODES = VOUCHER_TYPES.map((type) => type.code);

/** DXB - SI - 2026 - 00001, each part labelled. */
const NumberAnatomy: FC<{ branch: string; year: string }> = ({
  branch,
  year,
}) => (
  <div className="voucher-anatomy" aria-label="How voucher numbers are built">
    {[
      { value: branch, label: "Branch" },
      { value: "SI", label: "Type" },
      { value: year, label: "Financial year" },
      { value: "00001", label: "Running number" },
    ].map((part, index) => (
      <div key={part.label} className="voucher-anatomy-part">
        {index > 0 && (
          <Typography.Text type="secondary" className="voucher-anatomy-dash">
            –
          </Typography.Text>
        )}
        <div className="voucher-anatomy-cell">
          <Typography.Text className="voucher-anatomy-value">
            {part.value}
          </Typography.Text>
          <Typography.Text type="secondary" className="voucher-anatomy-label">
            {part.label}
          </Typography.Text>
        </div>
      </div>
    ))}
  </div>
);

/**
 * All vouchers: the list of every type, then the next number of each voucher type
 * in the active branch for a voucher dated on the chosen day.
 */
const VouchersPage: FC = () => {
  const { activeBranch } = useBranch();
  const can = usePermission();
  const canCreate = can("voucher.create");
  const canManagePeriods = can("period.manage");
  const [day, setDay] = useState<Dayjs>(() => dayjs());
  const date = fromDayjs(day);

  const previews = useNextVoucherNumbersQueries(TYPE_CODES, date, canCreate);
  const yearCode = previews.find((query) => query.data)?.data?.financialYear
    .code;
  // Any type will do: the seven answer in any order, and all share the year.
  const noYear = previews.some(
    (query) => query.error?.code === "NO_FINANCIAL_YEAR",
  );
  const otherError = !noYear
    ? previews.find((query) => query.isError)?.error
    : undefined;
  const branchCode = activeBranch?.code ?? "DXB";

  return (
    <div className="vouchers-page">
      <PageHeader
        eyebrow="Vouchers"
        title="All vouchers"
        description="Every voucher in this branch. Find one, open it, or pick drafts and post them together."
      />

      <VoucherList />

      <section className="voucher-numbering">
        <div className="voucher-numbering-head">
          <div className="voucher-numbering-heading">
            <Typography.Title level={5} className="voucher-numbering-title">
              Next voucher numbers
            </Typography.Title>
            <Typography.Text type="secondary">
              {activeBranch?.name ?? "This branch"}
              {yearCode ? ` · FY ${yearCode}` : ""}
            </Typography.Text>
          </div>
          {canCreate && (
            <label className="voucher-numbering-date">
              <Typography.Text type="secondary">
                For a voucher dated
              </Typography.Text>
              <DatePicker
                value={day}
                onChange={(value) => value && setDay(value)}
                allowClear={false}
                aria-label="Voucher date"
              />
            </label>
          )}
        </div>

        <NumberAnatomy
          branch={branchCode}
          year={yearCode ?? String(day.year())}
        />

        {!canCreate ? (
          <Alert
            type="info"
            showIcon
            title="You can view vouchers here but not create them"
            description="Next numbers are shown to people who can create vouchers."
          />
        ) : noYear ? (
          <Alert
            type="error"
            showIcon
            title={`No financial year covers ${formatCalendarDate(date)}`}
            description="Vouchers take the financial year's code in their number, so none can be saved on this date."
            action={
              canManagePeriods && (
                <Link to={PATHS.financialYears}>
                  <Button size="small">Financial years</Button>
                </Link>
              )
            }
          />
        ) : otherError ? (
          <Alert
            type="error"
            showIcon
            title="Couldn't load the next numbers"
            description={otherError.message}
          />
        ) : (
          <>
            <PeriodStatusAlert date={date} />
            <div className="voucher-numbering-grid">
              {VOUCHER_TYPES.map((type, index) => {
                const preview = previews[index];
                return (
                  <Link
                    key={type.code}
                    to={type.path}
                    className="voucher-type-tile"
                  >
                    <div
                      className={`voucher-type-icon voucher-tone-${type.tone}`}
                      aria-hidden="true"
                    >
                      {type.icon}
                    </div>
                    <div className="voucher-type-body">
                      <Typography.Text strong className="voucher-type-name">
                        {type.plural}
                      </Typography.Text>
                      {preview?.data ? (
                        <VoucherNumber
                          number={preview.data.nextNumber}
                          copyable={false}
                        />
                      ) : (
                        <Skeleton.Input active size="small" />
                      )}
                    </div>
                    <RightOutlined className="voucher-type-arrow" />
                  </Link>
                );
              })}
            </div>
          </>
        )}

        <Typography.Text type="secondary" className="voucher-numbering-note">
          <InfoCircleOutlined /> Previews only: nothing is used until a voucher
          is saved. If someone saves first, you get the next number. Numbers
          can't be typed or changed, and a cancelled voucher keeps its number,
          so there are no gaps.
        </Typography.Text>
      </section>
    </div>
  );
};

export default VouchersPage;
