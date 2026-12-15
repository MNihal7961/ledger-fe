import { Typography } from "antd";
import type { FC, ReactNode } from "react";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import "./PageHeader.scss";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Small line above the title, such as the menu section or today's date. */
  eyebrow?: ReactNode;
  /**
   * Keep the eyebrow on desktop too. By default it shows only below 992px, where the
   * top bar has no breadcrumb to name the section.
   */
  eyebrowAlways?: boolean;
  /** Buttons on the right; they wrap under the title on small screens. */
  actions?: ReactNode;
  /** Small tags beside the title, such as a status. */
  tags?: ReactNode;
  /** Browser tab title. Defaults to `title` when that is plain text. */
  documentTitle?: string;
}

/** Title block at the top of every page, so all pages start the same way. */
const PageHeader: FC<PageHeaderProps> = ({
  title,
  description,
  eyebrow,
  eyebrowAlways = false,
  actions,
  tags,
  documentTitle,
}) => {
  useDocumentTitle(
    documentTitle ?? (typeof title === "string" ? title : undefined),
  );

  return (
    <div className="page-header">
      <div className="page-header-text">
        {eyebrow && (
          <Typography.Text
            type="secondary"
            className={
              eyebrowAlways
                ? "page-header-eyebrow"
                : "page-header-eyebrow page-header-eyebrow-compact"
            }
          >
            {eyebrow}
          </Typography.Text>
        )}
        <div className="page-header-title-row">
          <Typography.Title level={3} className="page-header-title">
            {title}
          </Typography.Title>
          {tags}
        </div>
        {description && (
          <Typography.Text type="secondary" className="page-header-description">
            {description}
          </Typography.Text>
        )}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </div>
  );
};

export default PageHeader;
