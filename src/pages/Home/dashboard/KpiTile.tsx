import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  MinusOutlined,
} from "@ant-design/icons";
import { Tooltip, Typography } from "antd";
import type { FC, ReactNode } from "react";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import {
  changeTone,
  formatChange,
  type Change,
} from "../../../utils/dashboard.ts";
import { CHART_COLORS } from "./chartTheme.ts";
import "./KpiTile.scss";

interface KpiTileProps {
  label: string;
  icon: ReactNode;
  /** Already formatted. */
  value: string;
  currency: string;
  hint: ReactNode;
  /** This month against last month; omitted when the figure has no month view. */
  change?: Change & { direction: "up-good" | "up-bad"; previousLabel: string };
  /** Up to 12 points, oldest first; the last one is this month. */
  trend?: number[];
  trendLabel?: string;
}

const lastDot =
  (count: number) =>
  ({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) =>
    index === count - 1 && cx !== undefined && cy !== undefined ? (
      <circle
        key="last"
        cx={cx}
        cy={cy}
        r={4}
        fill={CHART_COLORS.moneyIn}
        stroke={CHART_COLORS.surface}
        strokeWidth={2}
      />
    ) : (
      <g key={`dot-${index}`} />
    );

/** A headline figure with its change since last month and a small trend line. */
const KpiTile: FC<KpiTileProps> = ({
  label,
  icon,
  value,
  currency,
  hint,
  change,
  trend,
  trendLabel,
}) => {
  const tone = change ? changeTone(change.change, change.direction) : "flat";
  const arrow = !change?.change ? (
    <MinusOutlined />
  ) : change.change > 0 ? (
    <ArrowUpOutlined />
  ) : (
    <ArrowDownOutlined />
  );
  const data = trend?.map((v, i) => ({ i, v })) ?? [];

  return (
    <section className="kpi-tile">
      <div className="kpi-tile-head">
        <Typography.Text type="secondary" className="kpi-tile-label">
          {label}
        </Typography.Text>
        <span className="kpi-tile-icon" aria-hidden="true">
          {icon}
        </span>
      </div>

      <div className="kpi-tile-value-row">
        <Typography.Text className="kpi-tile-value">{value}</Typography.Text>
        <Typography.Text type="secondary" className="kpi-tile-currency">
          {currency}
        </Typography.Text>
      </div>

      <div className="kpi-tile-foot">
        {/* Nothing to compare with when last month was zero: no badge. */}
        {change && change.change !== null && (
          <Tooltip
            title={`This month against ${change.previousLabel}`}
            placement="bottom"
          >
            <span
              className={`kpi-tile-change kpi-tile-change-${tone}`}
              tabIndex={0}
            >
              {arrow}
              {formatChange(change.change)}
            </span>
          </Tooltip>
        )}
        <Typography.Text
          type="secondary"
          className="kpi-tile-hint"
          ellipsis={{ tooltip: true }}
        >
          {hint}
        </Typography.Text>
      </div>

      {data.length > 1 && (
        <div className="kpi-tile-trend" role="img" aria-label={trendLabel}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 6, right: 6, bottom: 6, left: 6 }}
            >
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Line
                type="monotone"
                dataKey="v"
                stroke={CHART_COLORS.muted}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={lastDot(data.length)}
                activeDot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

export default KpiTile;
