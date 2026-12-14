import { Typography } from "antd";
import type { FC, ReactNode } from "react";
import "./PageHeader.scss";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Small line above the title, such as the menu section or today's date. */
  eyebrow?: ReactNode;
  /** Buttons on the right; they wrap under the title on small screens. */
  actions?: ReactNode;
}

/** Title block at the top of every page, so all pages start the same way. */
const PageHeader: FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  actions,
}) => (
  <div className="page-header">
    <div className="page-header-text">
      {eyebrow && (
        <Typography.Text type="secondary" className="page-header-eyebrow">
          {eyebrow}
        </Typography.Text>
      )}
      <Typography.Title level={3} className="page-header-title">
        {title}
      </Typography.Title>
      {description && (
        <Typography.Text type="secondary" className="page-header-description">
          {description}
        </Typography.Text>
      )}
    </div>
    {actions && <div className="page-header-actions">{actions}</div>}
  </div>
);

export default PageHeader;
