import { Table, Typography } from "antd";
import type { FC, ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from "recharts";
import type { DashboardMonth } from "../../../interface/report.ts";
import { compactAmount, type ChartMonth } from "../../../utils/dashboard.ts";
import { formatAmount } from "../../../utils/money.ts";
import ChartCard, { type LegendItem } from "./ChartCard.tsx";
import { AXIS_TICK, CHART_COLORS } from "./chartTheme.ts";
import "./MonthlyBarsChart.scss";

export interface MonthlySeries {
  key: Exclude<keyof DashboardMonth, "month">;
  label: string;
  color: string;
}

interface MonthlyBarsChartProps {
  title: string;
  subtitle: string;
  currency: string;
  data: ChartMonth[];
  series: MonthlySeries[];
  /** A figure shown under the series in the tooltip and as the table's last column. */
  summary?: MonthlySeries;
  empty: boolean;
}

const RADIUS = 4;

/** A bar with a rounded end away from the baseline, square at the baseline. */
const roundedBar = ({
  x,
  y,
  width,
  height,
  fill,
  value,
}: BarShapeProps): ReactNode => {
  const top = Math.min(y, y + height);
  const h = Math.abs(height);
  if (!h || !width) return null;
  const r = Math.min(RADIUS, h, width / 2);
  const negative = (Array.isArray(value) ? value[1] : value) < 0;
  const right = x + width;
  const bottom = top + h;
  const d = negative
    ? `M${x},${top}H${right}V${bottom - r}Q${right},${bottom} ${right - r},${bottom}H${x + r}Q${x},${bottom} ${x},${bottom - r}Z`
    : `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${right - r}Q${right},${top} ${right},${top + r}V${bottom}Z`;
  return <path d={d} fill={fill} />;
};

const MonthTooltip: FC<
  TooltipContentProps & {
    series: MonthlySeries[];
    summary?: MonthlySeries;
    currency: string;
  }
> = ({ active, payload, series, summary, currency }) => {
  const month = payload?.[0]?.payload as ChartMonth | undefined;
  if (!active || !month) return null;
  return (
    <div className="monthly-tooltip">
      <Typography.Text strong className="monthly-tooltip-title">
        {month.fullLabel}
      </Typography.Text>
      {series.map((s) => (
        <div key={s.key} className="monthly-tooltip-row">
          <span
            className="monthly-tooltip-swatch"
            style={{ background: s.color }}
            aria-hidden="true"
          />
          <Typography.Text type="secondary">{s.label}</Typography.Text>
          <Typography.Text className="monthly-tooltip-amount">
            {formatAmount(month.raw[s.key])}
          </Typography.Text>
        </div>
      ))}
      {summary && (
        <div className="monthly-tooltip-row monthly-tooltip-summary">
          <span className="monthly-tooltip-swatch" aria-hidden="true" />
          <Typography.Text type="secondary">{summary.label}</Typography.Text>
          <Typography.Text strong className="monthly-tooltip-amount">
            {formatAmount(month.raw[summary.key])}
          </Typography.Text>
        </div>
      )}
      <Typography.Text type="secondary" className="monthly-tooltip-currency">
        {currency}
      </Typography.Text>
    </div>
  );
};

/** Two series side by side per month, on one axis, with a table view. */
const MonthlyBarsChart: FC<MonthlyBarsChartProps> = ({
  title,
  subtitle,
  currency,
  data,
  series,
  summary,
  empty,
}) => {
  const legend: LegendItem[] = series.map(({ label, color }) => ({
    label,
    color,
  }));
  const columns = [...series, ...(summary ? [summary] : [])];

  const chart = empty ? (
    <div className="monthly-empty">
      <Typography.Text type="secondary">
        Nothing posted in the last 12 months yet.
      </Typography.Text>
    </div>
  ) : (
    <div
      className="monthly-chart"
      role="img"
      aria-label={`${title}, ${subtitle}. Switch to the table for the figures.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          barGap={2}
          barCategoryGap="28%"
          margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.baseline }}
            interval="preserveStartEnd"
            minTickGap={6}
            tickMargin={8}
          />
          <YAxis
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickFormatter={compactAmount}
            width={48}
          />
          <ReferenceLine y={0} stroke={CHART_COLORS.baseline} />
          <Tooltip
            cursor={{ fill: CHART_COLORS.hover }}
            content={(props) => (
              <MonthTooltip
                {...props}
                series={series}
                summary={summary}
                currency={currency}
              />
            )}
          />
          {series.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              maxBarSize={24}
              shape={roundedBar}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  const table = (
    <Table<ChartMonth>
      size="small"
      pagination={false}
      rowKey="key"
      dataSource={data}
      scroll={{ y: 240 }}
      className="monthly-table"
      columns={[
        { title: "Month", dataIndex: "fullLabel", key: "month" },
        ...columns.map((s) => ({
          title: `${s.label} (${currency})`,
          key: s.key,
          align: "right" as const,
          className: "monthly-table-amount",
          render: (_: unknown, month: ChartMonth) =>
            formatAmount(month.raw[s.key]),
        })),
      ]}
    />
  );

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      legend={legend}
      chart={chart}
      table={table}
    />
  );
};

export default MonthlyBarsChart;
