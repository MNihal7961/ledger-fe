import { CheckCircleOutlined, EditOutlined, StopOutlined } from "@ant-design/icons";
import { Button, Tooltip } from "antd";
import type { FC } from "react";
import "./RowActions.scss";

interface RowActionsProps {
  // for screen readers, e.g. "Edit Cash"
  name: string;
  isActive: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
  // e.g. "System accounts stay active"
  lockedReason?: string;
}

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
