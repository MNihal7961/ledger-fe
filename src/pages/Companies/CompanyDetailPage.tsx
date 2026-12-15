import {
  ArrowLeftOutlined,
  BankOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  EditOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  StopOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import {
  Alert,
  Button,
  Empty,
  Result,
  Skeleton,
  Table,
  Tag,
  Tooltip,
  Typography,
  type TableColumnsType,
} from "antd";
import { useState, type FC, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import StatusTag from "../../components/common/StatusTag.tsx";
import { currencyLabel } from "../../config/currencies.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import {
  useCompanyBranchesQuery,
  useCompanyQuery,
} from "../../hooks/api/useCompanyApi.ts";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.ts";
import type { Branch } from "../../interface/company.ts";
import { PATHS } from "../../routes/paths.ts";
import { formatDate } from "../../utils/format.ts";
import BranchFormModal from "./BranchFormModal.tsx";
import CompanyFormModal from "./CompanyFormModal.tsx";
import {
  useConfirmBranchStatus,
  useConfirmCompanyStatus,
} from "./useStatusConfirm.tsx";
import "./Companies.scss";
import "./CompanyDetailPage.scss";

/** One company detail: an icon, its label, and the value or "Not added". */
const Detail: FC<{ icon: ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="company-detail">
    <div className="company-detail-icon" aria-hidden="true">
      {icon}
    </div>
    <div className="company-detail-text">
      <Typography.Text type="secondary" className="company-detail-label">
        {label}
      </Typography.Text>
      <Typography.Text
        type={value ? undefined : "secondary"}
        className="company-detail-value"
        ellipsis={{ tooltip: value || undefined }}
      >
        {value || "Not added"}
      </Typography.Text>
    </div>
  </div>
);

/** One company: its details, and its branches with create / edit / (de)activate. */
const CompanyDetailPage: FC = () => {
  const { companyId = "" } = useParams();
  const navigate = useNavigate();
  const company = useCompanyQuery(companyId);
  const branches = useCompanyBranchesQuery(companyId);
  const { branches: myBranches, activeBranch, switchBranch } = useBranch();
  const confirmCompanyStatus = useConfirmCompanyStatus();
  const confirmBranchStatus = useConfirmBranchStatus();
  useDocumentTitle(company.data?.name ?? "Company");

  const [companyFormOpen, setCompanyFormOpen] = useState(false);
  // null = closed; "new" = creating; a branch = editing it.
  const [branchTarget, setBranchTarget] = useState<Branch | "new" | null>(null);

  const backButton = (
    <Button
      type="text"
      size="small"
      icon={<ArrowLeftOutlined />}
      onClick={() => navigate(PATHS.companies)}
      className="company-back"
    >
      All companies
    </Button>
  );

  if (company.isError) {
    const notFound =
      company.error.status === 404 || company.error.status === 400;
    return (
      <Result
        status={notFound ? "404" : "error"}
        title={notFound ? "Company not found" : "Couldn't load this company"}
        subTitle={
          notFound
            ? "It may have been removed, or the link is wrong."
            : company.error.message
        }
        extra={backButton}
      />
    );
  }

  if (company.isPending) {
    return (
      <div className="companies-page">
        {backButton}
        <div className="companies-panel companies-panel-padded">
          <Skeleton active avatar paragraph={{ rows: 3 }} />
        </div>
      </div>
    );
  }

  const data = company.data;
  const branchList = branches.data ?? [];
  const activeCount = branchList.filter((branch) => branch.isActive).length;
  const canSwitchTo = (branchId: string) =>
    myBranches.some((item) => item.id === branchId);

  const columns: TableColumnsType<Branch> = [
    {
      title: "Branch",
      key: "branch",
      render: (_, branch) => (
        <div className="companies-cell-main">
          <div className="companies-cell-icon" aria-hidden="true">
            <ShopOutlined />
          </div>
          <div className="companies-cell-text">
            <div className="companies-cell-title">
              <Typography.Text strong>{branch.name}</Typography.Text>
              {branch.id === activeBranch?.id && (
                <Tag
                  color="blue"
                  variant="filled"
                  className="companies-current"
                >
                  Current
                </Tag>
              )}
            </div>
            <Typography.Text type="secondary" className="companies-cell-sub">
              Added {formatDate(branch.createdAt)}
            </Typography.Text>
          </div>
        </div>
      ),
    },
    {
      title: "Code",
      dataIndex: "code",
      width: 100,
      responsive: ["sm"],
      render: (code: string) => (
        <Tag variant="filled" className="companies-code">
          {code}
        </Tag>
      ),
    },
    {
      title: "Contact",
      key: "contact",
      // Narrow screens keep name, status and actions; Edit shows the contact details.
      responsive: ["lg"],
      render: (_, branch) =>
        branch.phone || branch.address ? (
          <div className="branch-contact">
            {branch.phone && (
              <div className="branch-contact-line">
                <PhoneOutlined className="branch-contact-icon" />
                <Typography.Text className="branch-contact-text">
                  {branch.phone}
                </Typography.Text>
              </div>
            )}
            {branch.address && (
              <div className="branch-contact-line">
                <EnvironmentOutlined className="branch-contact-icon" />
                <Typography.Text
                  className="branch-contact-text"
                  ellipsis={{ tooltip: true }}
                >
                  {branch.address}
                </Typography.Text>
              </div>
            )}
          </div>
        ) : (
          <Typography.Text type="secondary" className="branch-contact-text">
            No contact details
          </Typography.Text>
        ),
    },
    {
      title: "Status",
      dataIndex: "isActive",
      width: 110,
      render: (isActive: boolean) => <StatusTag active={isActive} />,
    },
    {
      title: <Typography.Text className="sr-only">Actions</Typography.Text>,
      key: "actions",
      align: "right",
      render: (_, branch) => (
        <div className="companies-actions">
          {branch.id !== activeBranch?.id && canSwitchTo(branch.id) && (
            <Button
              size="small"
              icon={<SwapOutlined />}
              onClick={() => switchBranch(branch.id)}
            >
              Switch here
            </Button>
          )}
          <Tooltip title="Edit">
            <Button
              size="small"
              type="text"
              icon={<EditOutlined />}
              aria-label={`Edit ${branch.name}`}
              onClick={() => setBranchTarget(branch)}
            />
          </Tooltip>
          <Tooltip title={branch.isActive ? "Deactivate" : "Activate"}>
            <Button
              size="small"
              type="text"
              danger={branch.isActive}
              icon={
                branch.isActive ? <StopOutlined /> : <CheckCircleOutlined />
              }
              aria-label={`${branch.isActive ? "Deactivate" : "Activate"} ${branch.name}`}
              onClick={() => confirmBranchStatus(branch)}
            />
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div className="companies-page">
      {backButton}

      {/* ---- Company summary ---- */}
      <div className="company-hero">
        <div className="company-hero-top">
          <div className="company-hero-identity">
            <div className="company-hero-icon" aria-hidden="true">
              <BankOutlined />
            </div>
            <div className="company-hero-info">
              <div className="company-hero-name-row">
                <Typography.Title level={3} className="company-hero-name">
                  {data.name}
                </Typography.Title>
                <StatusTag active={data.isActive} />
              </div>
              <div className="company-hero-tags">
                <Tag variant="filled" className="companies-code">
                  {data.code}
                </Tag>
                <Typography.Text type="secondary" className="company-hero-sub">
                  {currencyLabel(data.baseCurrency)} · {activeCount} of{" "}
                  {branchList.length}{" "}
                  {branchList.length === 1 ? "branch" : "branches"} active
                </Typography.Text>
              </div>
            </div>
          </div>
          <div className="company-hero-actions">
            <Button
              icon={<EditOutlined />}
              onClick={() => setCompanyFormOpen(true)}
            >
              Edit details
            </Button>
            <Button
              danger={data.isActive}
              icon={data.isActive ? <StopOutlined /> : <CheckCircleOutlined />}
              onClick={() => confirmCompanyStatus(data)}
            >
              {data.isActive ? "Deactivate" : "Activate"}
            </Button>
          </div>
        </div>

        <div className="company-details">
          <Detail
            icon={<DollarOutlined />}
            label="Base currency"
            value={currencyLabel(data.baseCurrency)}
          />
          <Detail icon={<FileTextOutlined />} label="TRN" value={data.trn} />
          <Detail icon={<MailOutlined />} label="Email" value={data.email} />
          <Detail icon={<PhoneOutlined />} label="Phone" value={data.phone} />
          <Detail
            icon={<EnvironmentOutlined />}
            label="Address"
            value={data.address}
          />
          <Detail
            icon={<SafetyCertificateOutlined />}
            label="Voucher approval"
            value={
              data.makerChecker
                ? "Maker–checker: another user posts"
                : "Off: makers post their own"
            }
          />
          <Detail
            icon={<CalendarOutlined />}
            label="Created"
            value={formatDate(data.createdAt)}
          />
        </div>
      </div>

      {!data.isActive && (
        <Alert
          type="warning"
          showIcon
          title="This company is inactive"
          description="None of its branches can be used until it's activated again."
        />
      )}

      {/* ---- Branches ---- */}
      <div className="companies-panel">
        <div className="companies-panel-header">
          <div className="companies-panel-heading">
            <div className="companies-panel-title-row">
              <Typography.Title level={5} className="companies-panel-title">
                Branches
              </Typography.Title>
              <Tag variant="filled" className="companies-count">
                {branchList.length}
              </Tag>
            </div>
            <Typography.Text
              type="secondary"
              className="companies-panel-description"
            >
              Each branch keeps its own vouchers and voucher numbers.
            </Typography.Text>
          </div>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setBranchTarget("new")}
          >
            New branch
          </Button>
        </div>

        {branches.isError ? (
          <Result
            status="error"
            title="Couldn't load branches"
            subTitle={branches.error.message}
            extra={
              <Button onClick={() => branches.refetch()}>Try again</Button>
            }
          />
        ) : (
          <Table<Branch>
            rowKey="id"
            columns={columns}
            dataSource={branchList}
            loading={branches.isPending}
            pagination={false}
            scroll={{ x: "max-content" }}
            rowClassName={(branch) =>
              branch.isActive ? "" : "companies-row-inactive"
            }
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="No branches yet"
                >
                  <Button
                    icon={<PlusOutlined />}
                    onClick={() => setBranchTarget("new")}
                  >
                    Add the first branch
                  </Button>
                </Empty>
              ),
            }}
          />
        )}
      </div>

      <CompanyFormModal
        open={companyFormOpen}
        company={data}
        onClose={() => setCompanyFormOpen(false)}
      />
      <BranchFormModal
        open={branchTarget !== null}
        companyId={data.id}
        companyName={data.name}
        companyCurrency={data.baseCurrency}
        branch={branchTarget === "new" ? null : branchTarget}
        onClose={() => setBranchTarget(null)}
      />
    </div>
  );
};

export default CompanyDetailPage;
