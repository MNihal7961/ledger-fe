import { ArrowRightOutlined } from "@ant-design/icons";
import { Tag, Typography } from "antd";
import { useMemo, type FC } from "react";
import type { AuditChange } from "../../interface/audit.ts";
import { groupChanges } from "../../utils/auditLog.ts";
import "./ChangesTable.scss";

/**
 * What an edit changed, field by field: before → after, grouped as the voucher
 * reads (its fields, each line, totals). Whole lines added or removed say so.
 */
const ChangesTable: FC<{ changes: AuditChange[] }> = ({ changes }) => {
  const groups = useMemo(() => groupChanges(changes), [changes]);

  return (
    <div className="changes-table" role="table" aria-label="Changes">
      <div className="changes-row changes-head" role="row">
        <Typography.Text type="secondary" role="columnheader">
          Field
        </Typography.Text>
        <Typography.Text type="secondary" role="columnheader">
          Before
        </Typography.Text>
        <span aria-hidden="true" />
        <Typography.Text type="secondary" role="columnheader">
          After
        </Typography.Text>
      </div>
      {groups.map((group) => (
        <div key={group.key} role="rowgroup" className="changes-group">
          {group.title && (
            <div className="changes-row changes-group-title" role="row">
              <Typography.Text strong role="cell">
                {group.title}
              </Typography.Text>
              {group.kind !== "changed" && (
                <Tag
                  variant="outlined"
                  color={group.kind === "added" ? "green" : "red"}
                  className="changes-kind"
                >
                  {group.kind === "added" ? "Added" : "Removed"}
                </Tag>
              )}
            </div>
          )}
          {group.rows.map((row) => (
            <div key={row.path} className="changes-row" role="row">
              <Typography.Text type="secondary" role="cell">
                {row.label}
              </Typography.Text>
              <Typography.Text
                role="cell"
                delete={row.from !== "—" && group.kind !== "added"}
                type={row.from === "—" ? "secondary" : undefined}
                className="changes-value"
              >
                {row.from}
              </Typography.Text>
              <ArrowRightOutlined className="changes-arrow" aria-label="to" />
              <Typography.Text
                role="cell"
                strong={row.to !== "—"}
                type={row.to === "—" ? "secondary" : undefined}
                className="changes-value"
              >
                {row.to}
              </Typography.Text>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default ChangesTable;
