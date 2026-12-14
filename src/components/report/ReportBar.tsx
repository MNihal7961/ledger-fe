import { DownloadOutlined } from "@ant-design/icons";
import { Button, Segmented, Typography } from "antd";
import type { FC, ReactNode } from "react";
import type { ReportScope } from "../../interface/report.ts";
import "./ReportBar.scss";

/** A labelled choice in the report bar. */
export const ReportControl: FC<{ label: string; children: ReactNode }> = ({
  label,
  children,
}) => (
  <label className="report-control">
    <Typography.Text type="secondary" className="report-control-label">
      {label}
    </Typography.Text>
    {children}
  </label>
);

interface ReportBarProps {
  /** The report's own choices: period, date, party type. */
  children: ReactNode;
  scope: ReportScope;
  onScope: (scope: ReportScope) => void;
  /** Only people with a company-wide role get the all-branches view. */
  canAllBranches: boolean;
  onExport: () => void;
  exporting: boolean;
  exportDisabled?: boolean;
}

/** The choices above every report, the branch / all-branches switch and Export. */
const ReportBar: FC<ReportBarProps> = ({
  children,
  scope,
  onScope,
  canAllBranches,
  onExport,
  exporting,
  exportDisabled,
}) => (
  <section className="report-bar">
    <div className="report-bar-controls">{children}</div>
    <div className="report-bar-actions">
      {canAllBranches && (
        <Segmented<ReportScope>
          value={scope}
          onChange={onScope}
          options={[
            { value: "branch", label: "This branch" },
            { value: "company", label: "All branches" },
          ]}
          aria-label="Branches"
        />
      )}
      <Button
        icon={<DownloadOutlined />}
        onClick={onExport}
        loading={exporting}
        disabled={exportDisabled}
      >
        Export CSV
      </Button>
    </div>
  </section>
);

export default ReportBar;
