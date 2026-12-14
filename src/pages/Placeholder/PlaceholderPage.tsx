import { AppstoreOutlined, ArrowLeftOutlined } from "@ant-design/icons";
import { Button, Typography } from "antd";
import type { FC } from "react";
import { useNavigate } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import type { RoutedNavLink } from "../../config/navigation.tsx";
import { PATHS } from "../../routes/paths.ts";
import "./PlaceholderPage.scss";

/** Stand-in for a menu page that isn't built yet. */
const PlaceholderPage: FC<{ link: RoutedNavLink }> = ({ link }) => {
  const navigate = useNavigate();

  return (
    <div className="placeholder-page">
      <PageHeader title={link.label} eyebrow={link.section?.label} />

      <div className="placeholder-page-panel">
        <div className="placeholder-page-icon" aria-hidden="true">
          {link.icon ?? link.section?.icon ?? <AppstoreOutlined />}
        </div>
        <Typography.Title level={4} className="placeholder-page-title">
          Coming soon
        </Typography.Title>
        <Typography.Paragraph
          type="secondary"
          className="placeholder-page-text"
        >
          {link.label} is planned but hasn't been built yet. Check back soon.
        </Typography.Paragraph>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate(PATHS.home)}
        >
          Back to dashboard
        </Button>
      </div>
    </div>
  );
};

export default PlaceholderPage;
