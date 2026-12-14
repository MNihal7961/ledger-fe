import {
  CalendarOutlined,
  ClockCircleOutlined,
  DesktopOutlined,
  LogoutOutlined,
  MailOutlined,
  MobileOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { Avatar, Button, Grid, Tag, Typography } from "antd";
import type { FC, ReactNode } from "react";
import RoleAccessList from "../../components/auth/RoleAccessList.tsx";
import PageHeader from "../../components/common/PageHeader.tsx";
import { useAuth } from "../../context/auth/useAuth.ts";
import { useBranch } from "../../context/branch/useBranch.ts";
import { useConfirmLogoutAll } from "../../hooks/useConfirmLogoutAll.tsx";
import type { UserStatus } from "../../interface/user.ts";
import { getCurrentDevice } from "../../utils/device.ts";
import { formatDate, formatDateTime, getInitials } from "../../utils/format.ts";
import ChangePasswordForm from "./ChangePasswordForm.tsx";
import ProfileSection, { ProfileField } from "./ProfileSection.tsx";
import "./ProfilePage.scss";

const STATUS_TAG: Record<UserStatus, { color: string; label: string }> = {
  active: { color: "success", label: "Active" },
  inactive: { color: "default", label: "Inactive" },
  suspended: { color: "error", label: "Suspended" },
};

const HeroMeta: FC<{ icon: ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="profile-hero-meta-item">
    <div className="profile-hero-meta-icon" aria-hidden="true">
      {icon}
    </div>
    <div className="profile-hero-meta-text">
      <Typography.Text type="secondary" className="profile-hero-meta-label">
        {label}
      </Typography.Text>
      <Typography.Text strong className="profile-hero-meta-value">
        {value}
      </Typography.Text>
    </div>
  </div>
);

/** The logged-in user's details, password, sessions and access. */
const ProfilePage: FC = () => {
  const { user, roles } = useAuth();
  const { branches } = useBranch();
  const confirmLogoutAll = useConfirmLogoutAll();
  const screens = Grid.useBreakpoint();
  if (!user) return null; // ProtectedRoute only renders this page when logged in

  const status = STATUS_TAG[user.status];
  const device = getCurrentDevice();
  const roleNames = [...new Set(roles.map((role) => role.role.name))];

  return (
    <div className="profile-page">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Manage your account details, password and sessions."
      />

      <div className="profile-hero">
        <div className="profile-hero-identity">
          <Avatar size={screens.sm ? 72 : 56} className="profile-hero-avatar">
            {getInitials(user.name)}
          </Avatar>
          <div className="profile-hero-info">
            <div className="profile-hero-name-row">
              <Typography.Title level={4} className="profile-hero-name">
                {user.name}
              </Typography.Title>
              <Tag color={status.color} className="profile-hero-tag">
                {status.label}
              </Tag>
            </div>
            <div className="profile-hero-line">
              <MailOutlined className="profile-hero-line-icon" />
              <Typography.Text type="secondary" ellipsis>
                {user.email}
              </Typography.Text>
            </div>
            {roleNames.length > 0 && (
              <div className="profile-hero-roles">
                {roleNames.map((name) => (
                  <Tag
                    key={name}
                    color="blue"
                    variant="filled"
                    icon={<SafetyCertificateOutlined />}
                    className="profile-hero-tag"
                  >
                    {name}
                  </Tag>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="profile-hero-meta">
          <HeroMeta
            icon={<CalendarOutlined />}
            label="Member since"
            value={formatDate(user.createdAt)}
          />
          <HeroMeta
            icon={<ClockCircleOutlined />}
            label="Last login"
            value={formatDateTime(user.lastLoginAt)}
          />
        </div>
      </div>

      <div className="profile-page-grid">
        <div className="profile-page-column">
          <ProfileSection
            title="Account details"
            description="Your contact details and account information."
          >
            <div className="profile-fields">
              <ProfileField label="Full name">{user.name}</ProfileField>
              <ProfileField label="Email">
                <Typography.Text copyable>{user.email}</Typography.Text>
              </ProfileField>
              <ProfileField label="Phone">
                {user.phone ?? (
                  <Typography.Text type="secondary">Not added</Typography.Text>
                )}
              </ProfileField>
              <ProfileField label="Email verification">
                {user.isEmailVerified ? (
                  <Tag color="success" className="profile-hero-tag">
                    Verified
                  </Tag>
                ) : (
                  <Tag color="warning" className="profile-hero-tag">
                    Not verified
                  </Tag>
                )}
              </ProfileField>
            </div>
          </ProfileSection>

          <ProfileSection
            title="Sessions"
            description="Where you're logged in. End every session if a device is lost."
          >
            <div className="profile-session">
              <div className="profile-session-icon" aria-hidden="true">
                {device.mobile ? <MobileOutlined /> : <DesktopOutlined />}
              </div>
              <div className="profile-session-text">
                <Typography.Text strong>
                  {device.browser} on {device.os}
                </Typography.Text>
                <div className="profile-session-status">
                  <div className="profile-session-dot" aria-hidden="true" />
                  <Typography.Text
                    type="secondary"
                    className="profile-session-status-text"
                  >
                    Active now
                  </Typography.Text>
                </div>
              </div>
              <Tag color="blue" variant="filled" className="profile-hero-tag">
                This device
              </Tag>
            </div>

            <div className="profile-session-danger">
              <div className="profile-session-danger-text">
                <Typography.Text strong>Log out of all devices</Typography.Text>
                <Typography.Text
                  type="secondary"
                  className="profile-session-status-text"
                >
                  Ends every session, including this one.
                </Typography.Text>
              </div>
              <Button danger icon={<LogoutOutlined />} onClick={confirmLogoutAll}>
                Log out everywhere
              </Button>
            </div>
          </ProfileSection>
        </div>

        <div className="profile-page-column">
          <ProfileSection
            title="Change password"
            description="After changing it you'll be logged out everywhere and asked to log in again."
          >
            <ChangePasswordForm />
          </ProfileSection>
        </div>
      </div>

      <ProfileSection
        plain
        title="Roles & access"
        description="Your role in each branch and what it allows. Roles are managed by an administrator."
      >
        <RoleAccessList
          roles={roles}
          branchLabel={(branchId) => {
            const branch = branches.find((item) => item.id === branchId);
            return branch
              ? `${branch.name} (${branch.code}) · ${branch.company.name}`
              : "A branch that is no longer active";
          }}
        />
      </ProfileSection>
    </div>
  );
};

export default ProfilePage;
