import { Typography } from "antd";
import type { FC, ReactNode } from "react";

interface ProfileSectionProps {
  title: string;
  description?: string;
  /** Heading only, no panel: for content that brings its own panels. */
  plain?: boolean;
  children: ReactNode;
}

/** A titled panel on the profile page. */
const ProfileSection: FC<ProfileSectionProps> = ({
  title,
  description,
  plain = false,
  children,
}) => (
  <div className={plain ? "profile-section-plain" : "profile-section"}>
    <div className="profile-section-header">
      <Typography.Title level={5} className="profile-section-title">
        {title}
      </Typography.Title>
      {description && (
        <Typography.Text
          type="secondary"
          className="profile-section-description"
        >
          {description}
        </Typography.Text>
      )}
    </div>
    <div className="profile-section-body">{children}</div>
  </div>
);

interface ProfileFieldProps {
  label: string;
  children: ReactNode;
}

/** One label / value pair inside a section. */
export const ProfileField: FC<ProfileFieldProps> = ({ label, children }) => (
  <div className="profile-field">
    <Typography.Text type="secondary" className="profile-field-label">
      {label}
    </Typography.Text>
    <div className="profile-field-value">
      {typeof children === "string" ? (
        <Typography.Text>{children}</Typography.Text>
      ) : (
        children
      )}
    </div>
  </div>
);

export default ProfileSection;
