import { CheckCircleFilled, CheckCircleOutlined } from "@ant-design/icons";
import { Typography } from "antd";
import type { FC } from "react";
import { PASSWORD_REQUIREMENTS } from "../../utils/password.ts";
import "./PasswordChecklist.scss";

/** Ticks off each requirement as the user types. */
const PasswordChecklist: FC<{ value: string }> = ({ value }) => (
  <div className="password-checklist" aria-live="polite">
    {PASSWORD_REQUIREMENTS.map(({ label, test }) => {
      const met = test(value);
      return (
        <div
          key={label}
          className={
            met
              ? "password-checklist-item password-checklist-item-met"
              : "password-checklist-item"
          }
        >
          {met ? (
            <CheckCircleFilled className="password-checklist-icon" />
          ) : (
            <CheckCircleOutlined className="password-checklist-icon" />
          )}
          <Typography.Text
            type={met ? undefined : "secondary"}
            className="password-checklist-label"
          >
            {label}
          </Typography.Text>
        </div>
      );
    })}
  </div>
);

export default PasswordChecklist;
