import { Tag, Typography } from "antd";
import type { FC, ReactNode } from "react";
import "./ListPanel.scss";

interface ListPanelProps {
  title: string;
  count?: number;
  filters?: ReactNode;
  children: ReactNode;
}

const ListPanel: FC<ListPanelProps> = ({ title, count, filters, children }) => (
  <div className="list-panel">
    <div className="list-panel-toolbar">
      <div className="list-panel-heading">
        <Typography.Title level={5} className="list-panel-title">
          {title}
        </Typography.Title>
        {count !== undefined && (
          <Tag variant="filled" className="list-panel-count">
            {count}
          </Tag>
        )}
      </div>
      {filters && <div className="list-panel-filters">{filters}</div>}
    </div>
    {children}
  </div>
);

export default ListPanel;
