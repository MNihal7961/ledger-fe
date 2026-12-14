import {
  BankOutlined,
  EditOutlined,
  MoreOutlined,
  PlusOutlined,
  RightOutlined,
  StopOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import {
  Button,
  Dropdown,
  Empty,
  Result,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from "antd";
import { useState, type FC } from "react";
import { Link, useNavigate } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import { currencyLabel } from "../../config/currencies.ts";
import StatusTag from "../../components/common/StatusTag.tsx";
import { useCompaniesQuery } from "../../hooks/api/useCompanyApi.ts";
import type { Company } from "../../interface/company.ts";
import { companyPath } from "../../routes/paths.ts";
import CompanyFormModal from "./CompanyFormModal.tsx";
import { useConfirmCompanyStatus } from "./useStatusConfirm.tsx";
import "./Companies.scss";

/** Every company, with links to manage each one's branches. Needs company.manage. */
const CompaniesPage: FC = () => {
  const companies = useCompaniesQuery();
  const navigate = useNavigate();
  const confirmStatus = useConfirmCompanyStatus();

  // null = closed; "new" = creating; a company = editing it.
  const [formTarget, setFormTarget] = useState<Company | "new" | null>(null);

  const columns: TableColumnsType<Company> = [
    {
      title: "Company",
      key: "company",
      render: (_, company) => (
        <div className="companies-cell-main">
          <div className="companies-cell-icon" aria-hidden="true">
            <BankOutlined />
          </div>
          <div className="companies-cell-text">
            <Link to={companyPath(company.id)} className="companies-link">
              <Typography.Text strong>{company.name}</Typography.Text>
            </Link>
            <Typography.Text type="secondary" className="companies-cell-sub">
              {company.email || "No email added"}
            </Typography.Text>
          </div>
        </div>
      ),
    },
    {
      title: "Code",
      dataIndex: "code",
      responsive: ["sm"],
      render: (code: string) => (
        <Tag variant="filled" className="companies-code">
          {code}
        </Tag>
      ),
    },
    {
      title: "Currency",
      dataIndex: "baseCurrency",
      // Narrow screens keep name, status and actions; these show on the detail page.
      responsive: ["lg"],
      render: (code: string) => currencyLabel(code),
    },
    {
      title: "TRN",
      dataIndex: "trn",
      responsive: ["lg"],
      render: (trn: string) =>
        trn || <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: "Status",
      dataIndex: "isActive",
      render: (isActive: boolean) => <StatusTag active={isActive} />,
    },
    {
      title: <Typography.Text className="sr-only">Actions</Typography.Text>,
      key: "actions",
      align: "right",
      render: (_, company) => (
        <div className="companies-actions">
          {/* Hidden on phones, where the company name (a link to the same page) is enough. */}
          <Button
            size="small"
            className="companies-open"
            onClick={() => navigate(companyPath(company.id))}
          >
            Branches
            <RightOutlined />
          </Button>
          <Dropdown
            trigger={["click"]}
            placement="bottomRight"
            menu={{
              items: [
                { key: "edit", icon: <EditOutlined />, label: "Edit details" },
                company.isActive
                  ? {
                      key: "status",
                      icon: <StopOutlined />,
                      label: "Deactivate",
                      danger: true,
                    }
                  : {
                      key: "status",
                      icon: <CheckCircleOutlined />,
                      label: "Activate",
                    },
              ],
              onClick: ({ key }) =>
                key === "edit"
                  ? setFormTarget(company)
                  : confirmStatus(company),
            }}
          >
            <Button
              size="small"
              type="text"
              icon={<MoreOutlined />}
              aria-label={`More actions for ${company.name}`}
            />
          </Dropdown>
        </div>
      ),
    },
  ];

  return (
    <div className="companies-page">
      <PageHeader
        eyebrow="Administration"
        title="Companies & branches"
        description="Each company has its own branches. Vouchers and reports belong to a branch."
        actions={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setFormTarget("new")}
          >
            New company
          </Button>
        }
      />

      <div className="companies-panel">
        {companies.isError ? (
          <Result
            status="error"
            title="Couldn't load companies"
            subTitle={companies.error.message}
            extra={
              <Button onClick={() => companies.refetch()}>Try again</Button>
            }
          />
        ) : (
          <Table<Company>
            rowKey="id"
            columns={columns}
            dataSource={companies.data}
            loading={companies.isPending}
            pagination={false}
            scroll={{ x: "max-content" }}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No companies yet"
                />
              ),
            }}
          />
        )}
      </div>

      <CompanyFormModal
        open={formTarget !== null}
        company={formTarget === "new" ? null : formTarget}
        onClose={() => setFormTarget(null)}
      />
    </div>
  );
};

export default CompaniesPage;
