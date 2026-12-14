import { CheckCircleOutlined, EditOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import type { FC } from "react";
import "./RowActions.scss";

interface RowActionsProps {
  /** The record's name, for screen readers: "Edit Cash". */
  name: string;
  isActive: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
  /** Set when it can't be deactivated, e.g. "System accounts stay active". */
  lockedReason?: string;
}

/** Edit and activate/deactivate icon buttons at the end of a table row. */
const RowActions: FC<RowActionsProps> = ({
  name,
  isActive,
  onEdit,
  onToggleActive,
  lockedReason,
}) => (
  <div className="row-actions">
    <Tooltip title="Edit">
      <Button
        type="text"
        size="small"
        icon={<EditOutlined />}
        onClick={onEdit}
        aria-label={`Edit ${name}`}
      />
    </Tooltip>
    <Tooltip title={lockedReason ?? (isActive ? "Deactivate" : "Activate")}>
      <Button
        type="text"
        size="small"
        danger={isActive && !lockedReason}
        disabled={Boolean(lockedReason)}
        icon={isActive ? <StopOutlined /> : <CheckCircleOutlined />}
        onClick={onToggleActive}
        aria-label={`${isActive ? "Deactivate" : "Activate"} ${name}`}
      />
    </Tooltip>
  </div>
);

export default RowActions;
