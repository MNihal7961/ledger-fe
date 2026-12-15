import {
  ApartmentOutlined,
  AuditOutlined,
  ClockCircleOutlined,
  CreditCardOutlined,
  FileTextOutlined,
  KeyOutlined,
  PlusOutlined,
  RightOutlined,
  RiseOutlined,
  SafetyCertificateOutlined,
  ScheduleOutlined,
  SwapOutlined,
  UserOutlined,
  WalletOutlined,
} from "@ant-design/icons";
import { Button, Segmented, Typography } from "antd";
import type { FC, ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import PageHeader from "../../components/common/PageHeader.tsx";
import { NAV_LINKS } from "../../config/navigation.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import { usePermission } from "../../hooks/usePermission.ts";
import type { ReportScope } from "../../interface/report.ts";
import { formatDate, formatDateTime } from "../../utils/format.ts";
import FinanceDashboard from "./dashboard/FinanceDashboard.tsx";
import RecentVouchers from "./dashboard/RecentVouchers.tsx";
import "./HomePage.scss";

type Tone = "blue" | "green" | "amber" | "violet" | "slate";

interface Shortcut {
  path: string;
  title: string;
  description: string;
  icon: ReactNode;
  tone: Tone;
}

// Common jobs. Each one is hidden when the user can't open its menu page.
const SHORTCUTS: Shortcut[] = [
  {
    path: "/vouchers/sales-invoices",
    title: "Sales invoices",
    description: "Bill customers and track what they owe.",
    icon: <FileTextOutlined />,
    tone: "blue",
  },
  {
    path: "/vouchers/receipts",
    title: "Receipts",
    description: "Record money received from customers.",
    icon: <WalletOutlined />,
    tone: "green",
  },
  {
    path: "/vouchers/payments",
    title: "Payments",
    description: "Record money paid to suppliers.",
    icon: <CreditCardOutlined />,
    tone: "amber",
  },
  {
    path: "/vouchers/journals",
    title: "Journals",
    description: "Adjust ledgers with balanced entries.",
    icon: <SwapOutlined />,
    tone: "violet",
  },
  {
    path: "/reports/trial-balance",
    title: "Trial balance",
    description: "Check that debits and credits agree.",
    icon: <ScheduleOutlined />,
    tone: "blue",
  },
  {
    path: "/reports/profit-and-loss",
    title: "Profit & loss",
    description: "Compare income against expenses.",
    icon: <RiseOutlined />,
    tone: "green",
  },
  {
    path: "/masters/accounts",
    title: "Chart of accounts",
    description: "Set up the accounts you post to.",
    icon: <ApartmentOutlined />,
    tone: "slate",
  },
  {
    path: "/audit",
    title: "Audit trail",
    description: "See who changed what, and when.",
    icon: <AuditOutlined />,
    tone: "slate",
  },
];

const getGreeting = (date: Date): string => {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const todayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const plural = (count: number, word: string): string =>
  `${count} ${count === 1 ? word : `${word}s`}`;

interface StatProps {
  icon: ReactNode;
  tone: Tone;
  label: string;
  value: ReactNode;
  hint: ReactNode;
}

const Stat: FC<StatProps> = ({ icon, tone, label, value, hint }) => (
  <div className="home-stat">
    <div className={`home-tone-icon home-tone-${tone}`} aria-hidden="true">
      {icon}
    </div>
    <div className="home-stat-text">
      <Typography.Text type="secondary" className="home-stat-label">
        {label}
      </Typography.Text>
      <Typography.Text strong className="home-stat-value" ellipsis>
        {value}
      </Typography.Text>
      <Typography.Text type="secondary" className="home-stat-hint" ellipsis>
        {hint}
      </Typography.Text>
    </div>
  </div>
);

interface SectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

const Section: FC<SectionProps> = ({ title, description, children }) => (
  <div className="home-section">
    <div className="home-section-header">
      <Typography.Title level={5} className="home-section-title">
        {title}
      </Typography.Title>
      <Typography.Text type="secondary" className="home-section-description">
        {description}
      </Typography.Text>
    </div>
    {children}
  </div>
);

/**
 * Start page. With report access: the branch's figures and charts. Without it: a
 * summary of the user's account, recent vouchers and shortcuts to common jobs.
 */
const HomePage: FC = () => {
  const { user, roles } = useAuth();
  const { activeBranch } = useBranch();
  const can = usePermission();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  if (!user) return null; // ProtectedRoute only renders this page when logged in

  const showFigures = Boolean(activeBranch) && can("report.view");
  const canAllBranches = can("report.view", "global");
  const scope: ReportScope =
    canAllBranches && searchParams.get("scope") === "company"
      ? "company"
      : "branch";
  const setScope = (value: ReportScope) =>
    setSearchParams(value === "company" ? { scope: value } : {}, {
      replace: true,
    });

  const now = new Date();
  const firstName = user.name.split(/\s+/)[0] || user.name;

  // What applies right now: the active branch's roles and permissions. Without a
  // branch only global roles count, as on the server.
  const roleNames = activeBranch
    ? activeBranch.roles
    : roles
        .filter((role) => role.scope === "global")
        .map((role) => role.role.name);
  const permissions = activeBranch
    ? activeBranch.permissions
    : [
        ...new Set(
          roles
            .filter((role) => role.scope === "global")
            .flatMap((role) => role.permissions),
        ),
      ];
  const moduleCount = new Set(permissions.map((key) => key.split(".")[0])).size;

  const shortcuts = SHORTCUTS.filter((shortcut) => {
    const link = NAV_LINKS.find((item) => item.path === shortcut.path);
    return !link?.permission || can(link.permission, link.scope);
  });

  const newInvoice = can("voucher.create") && (
    <Button
      type="primary"
      icon={<PlusOutlined />}
      onClick={() => navigate("/vouchers/sales-invoices?new")}
    >
      New sales invoice
    </Button>
  );

  if (showFigures && activeBranch) {
    return (
      <div className="home-page">
        <PageHeader
          eyebrow={todayFormat.format(now)}
          eyebrowAlways
          title={`${getGreeting(now)}, ${firstName}`}
          documentTitle="Dashboard"
          description={
            scope === "company"
              ? `All branches of ${activeBranch.company.name}, in one view.`
              : `Here's how ${activeBranch.name} is doing.`
          }
          actions={
            <div className="home-actions">
              {canAllBranches && (
                <Segmented<ReportScope>
                  value={scope}
                  onChange={setScope}
                  options={[
                    { value: "branch", label: "This branch" },
                    { value: "company", label: "All branches" },
                  ]}
                  aria-label="Branches"
                />
              )}
              {newInvoice}
            </div>
          }
        />
        <FinanceDashboard
          scope={scope}
          branchName={activeBranch.name}
          canViewVouchers={can("voucher.view")}
          canCreate={can("voucher.create")}
        />
      </div>
    );
  }

  return (
    <div className="home-page">
      <PageHeader
        eyebrow={todayFormat.format(now)}
        eyebrowAlways
        title={`${getGreeting(now)}, ${firstName}`}
        documentTitle="Dashboard"
        description="Here's a quick look at your workspace."
        actions={newInvoice}
      />

      <div className="home-stats">
        <Stat
          icon={<SafetyCertificateOutlined />}
          tone="blue"
          label="Your role"
          value={roleNames.join(", ") || "No role"}
          hint={
            activeBranch
              ? `In ${activeBranch.name} (${activeBranch.code})`
              : "No branch selected"
          }
        />
        <Stat
          icon={<KeyOutlined />}
          tone="violet"
          label="Permissions"
          value={permissions.length}
          hint={`Across ${plural(moduleCount, "module")}`}
        />
        <Stat
          icon={<ClockCircleOutlined />}
          tone="amber"
          label="Last login"
          value={formatDateTime(user.lastLoginAt)}
          hint="This session"
        />
        <Stat
          icon={<UserOutlined />}
          tone="green"
          label="Member since"
          value={formatDate(user.createdAt)}
          hint={user.isEmailVerified ? "Email verified" : "Email not verified"}
        />
      </div>

      {activeBranch && can("voucher.view") && (
        <div className="home-recent">
          <RecentVouchers branchName={activeBranch.name} />
        </div>
      )}

      {shortcuts.length > 0 && (
        <Section
          title="Quick links"
          description="Jump straight to the jobs you do most."
        >
          <div className="home-shortcuts">
            {shortcuts.map((shortcut) => (
              <Link
                key={shortcut.path}
                to={shortcut.path}
                className="home-shortcut"
              >
                <div
                  className={`home-tone-icon home-tone-${shortcut.tone}`}
                  aria-hidden="true"
                >
                  {shortcut.icon}
                </div>
                <div className="home-shortcut-text">
                  <Typography.Text strong>{shortcut.title}</Typography.Text>
                  <Typography.Text
                    type="secondary"
                    className="home-shortcut-description"
                  >
                    {shortcut.description}
                  </Typography.Text>
                </div>
                <RightOutlined className="home-shortcut-arrow" />
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
};

export default HomePage;
