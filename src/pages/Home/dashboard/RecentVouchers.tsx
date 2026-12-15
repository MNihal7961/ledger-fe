import { RightOutlined } from "@ant-design/icons";
import { Skeleton, Typography } from "antd";
import type { FC } from "react";
import { Link } from "react-router";
import { VoucherStatusTag } from "../../../components/voucher/VoucherStatusTag.tsx";
import { voucherType } from "../../../config/voucherTypes.tsx";
import { useVoucherListQuery } from "../../../hooks/api/useVoucherApi.ts";
import { PATHS } from "../../../routes/paths.ts";
import { formatCalendarDate } from "../../../utils/calendarDate.ts";
import { formatAmount } from "../../../utils/money.ts";
import ChartCard from "./ChartCard.tsx";
import "./RecentVouchers.scss";

const LIMIT = 6;

/** The latest vouchers in this branch, newest first. */
const RecentVouchers: FC<{ branchName: string }> = ({ branchName }) => {
  const { data, isPending, isError } = useVoucherListQuery({
    page: 1,
    limit: LIMIT,
    sortBy: "createdAt",
    order: "desc",
  });
  const vouchers = data?.vouchers ?? [];

  return (
    <ChartCard
      title="Recent vouchers"
      subtitle={`Latest activity in ${branchName}`}
      extra={
        <Link to={PATHS.vouchers} className="recent-vouchers-all">
          View all <RightOutlined />
        </Link>
      }
      chart={
        isPending ? (
          <Skeleton active paragraph={{ rows: 5 }} title={false} />
        ) : isError ? (
          <Typography.Text type="secondary">
            Couldn't load the latest vouchers.
          </Typography.Text>
        ) : vouchers.length === 0 ? (
          <div className="recent-vouchers-empty">
            <Typography.Text type="secondary">No vouchers yet.</Typography.Text>
          </div>
        ) : (
          <ul className="recent-vouchers">
            {vouchers.map((voucher) => {
              const type = voucherType(voucher.type);
              return (
                <li key={voucher.id}>
                  <Link
                    to={`${type.path}/${voucher.id}`}
                    className="recent-vouchers-row"
                  >
                    <span
                      className={`recent-vouchers-icon home-tone-${type.tone}`}
                      aria-hidden="true"
                    >
                      {type.icon}
                    </span>
                    <span className="recent-vouchers-main">
                      <Typography.Text
                        strong
                        className="recent-vouchers-number"
                      >
                        {voucher.number ?? `${type.name} (draft)`}
                      </Typography.Text>
                      <Typography.Text
                        type="secondary"
                        className="recent-vouchers-party"
                        ellipsis
                      >
                        {voucher.party?.name ?? type.name} ·{" "}
                        {formatCalendarDate(voucher.date)}
                      </Typography.Text>
                    </span>
                    <span className="recent-vouchers-end">
                      <Typography.Text className="recent-vouchers-amount">
                        {voucher.currency && <span>{voucher.currency} </span>}
                        {formatAmount(voucher.total)}
                      </Typography.Text>
                      <VoucherStatusTag
                        status={voucher.status}
                        className="recent-vouchers-status"
                      />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      }
    />
  );
};

export default RecentVouchers;
