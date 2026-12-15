import { BarChartOutlined, TableOutlined } from "@ant-design/icons";
import { Segmented, Typography } from "antd";
import { useState, type FC, type ReactNode } from "react";
import "./ChartCard.scss";

export interface LegendItem {
  label: string;
  color: string;
}

interface ChartCardProps {
  title: string;
  subtitle?: ReactNode;
  legend?: LegendItem[];
  /** Right of the title, e.g. a link to the full report. */
  extra?: ReactNode;
  chart: ReactNode;
  /** The same figures as a table: always one click away. */
  table?: ReactNode;
  className?: string;
}

/** A dashboard panel: title, legend, and a chart that can switch to a table. */
const ChartCard: FC<ChartCardProps> = ({
  title,
  subtitle,
  legend,
  extra,
  chart,
  table,
  className,
}) => {
  const [view, setView] = useState<"chart" | "table">("chart");

  return (
    <section className={className ? `chart-card ${className}` : "chart-card"}>
      <header className="chart-card-header">
        <div className="chart-card-heading">
          <Typography.Title level={5} className="chart-card-title">
            {title}
          </Typography.Title>
          {subtitle && (
            <Typography.Text type="secondary" className="chart-card-subtitle">
              {subtitle}
            </Typography.Text>
          )}
        </div>
        <div className="chart-card-tools">
          {extra}
          {table && (
            <Segmented<"chart" | "table">
              size="small"
              value={view}
              onChange={setView}
              options={[
                {
                  value: "chart",
                  icon: <BarChartOutlined />,
                  title: "Chart",
                },
                { value: "table", icon: <TableOutlined />, title: "Table" },
              ]}
              aria-label={`${title}: chart or table`}
            />
          )}
        </div>
      </header>

      {legend && legend.length > 1 && view === "chart" && (
        <ul className="chart-card-legend">
          {legend.map((item) => (
            <li key={item.label} className="chart-card-legend-item">
              <span
                className="chart-card-swatch"
                style={{ background: item.color }}
                aria-hidden="true"
              />
              <Typography.Text type="secondary">{item.label}</Typography.Text>
            </li>
          ))}
        </ul>
      )}

      <div className="chart-card-body">
        {view === "table" && table ? table : chart}
      </div>
    </section>
  );
};

export default ChartCard;
