import {
  GlobalOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import { Alert, Form, Select, Tag, Typography } from "antd";
import { useEffect, useMemo, type FC } from "react";
import FormModal from "../../components/common/FormModal.tsx";
import { useBranch } from "../../context/branch/useBranch.ts";
import { useRolesQuery } from "../../hooks/api/useRoleApi.ts";
import { useSetUserRolesMutation } from "../../hooks/api/useUserApi.ts";
import type { ManagedUser } from "../../interface/user.ts";
import {
  sameAssignments,
  toAssignments,
  toRoleDraft,
  type UserRoleDraft,
} from "../../utils/userRoles.ts";
import "./UserRolesModal.scss";

interface RolesFormValues {
  global?: string | null;
  branches?: Record<string, string | null | undefined>;
}

interface BranchRow {
  id: string;
  code: string;
  name: string;
  /** Not in the active branch list: deactivated (or its company is). */
  inactive: boolean;
}

interface CompanyGroup {
  id: string;
  name: string;
  branches: BranchRow[];
}

const toDraft = (values: RolesFormValues): UserRoleDraft => ({
  globalRoleId: values.global ?? null,
  branchRoles: Object.fromEntries(
    Object.entries(values.branches ?? {}).filter(
      (entry): entry is [string, string] => Boolean(entry[1]),
    ),
  ),
});

interface UserRolesModalProps {
  open: boolean;
  user: ManagedUser | null;
  onClose: () => void;
}

/**
 * Which role a user has where: one role for every branch (global), and one per
 * branch on top of it. Saving replaces all of the user's roles at once.
 */
const UserRolesModal: FC<UserRolesModalProps> = ({ open, user, onClose }) => {
  const [form] = Form.useForm<RolesFormValues>();
  const values = Form.useWatch([], form) as RolesFormValues | undefined;
  const roles = useRolesQuery(open);
  const { branches } = useBranch();
  const setRoles = useSetUserRolesMutation();
  const saving = setRoles.isPending;

  const roleOptions = useMemo(
    () =>
      (roles.data ?? []).map((role) => ({
        value: role.id,
        label: role.name,
        description: role.description,
      })),
    [roles.data],
  );

  // Every active branch (an admin's switcher lists them all), plus any branch the
  // user holds a role in that has since been deactivated, so saving keeps it.
  const companies = useMemo<CompanyGroup[]>(() => {
    const groups = new Map<string, CompanyGroup>();
    const add = (company: { id: string; name: string }, row: BranchRow) => {
      const group = groups.get(company.id) ?? { ...company, branches: [] };
      if (!group.branches.some((item) => item.id === row.id))
        group.branches.push(row);
      groups.set(company.id, group);
    };
    for (const branch of branches) {
      add(branch.company, { ...branch, inactive: false });
    }
    for (const assignment of user?.assignments ?? []) {
      if (assignment.branch && assignment.company) {
        add(assignment.company, { ...assignment.branch, inactive: true });
      }
    }
    return [...groups.values()];
  }, [branches, user]);

  const initial = useMemo(() => toRoleDraft(user?.assignments ?? []), [user]);

  // The user's current roles every time it opens.
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      global: initial.globalRoleId,
      branches: initial.branchRoles,
    });
  }, [open, initial, form]);

  const draft = toDraft(values ?? {});
  const hasNoRoles = toAssignments(draft).length === 0;

  const handleOk = async () => {
    if (!user) return;
    const next = toDraft(form.getFieldsValue(true));
    if (sameAssignments(next, initial)) {
      onClose();
      return;
    }
    try {
      await setRoles.mutateAsync({
        userId: user.id,
        assignments: toAssignments(next),
      });
      onClose();
    } catch {
      // apiClient showed the error (e.g. a role with more access than yours).
    }
  };

  const roleSelect = (placeholder: string) => (
    <Select
      allowClear
      placeholder={placeholder}
      loading={roles.isPending}
      options={roleOptions}
      optionRender={(option) => (
        <div className="user-roles-option">
          <Typography.Text>{option.data.label}</Typography.Text>
          <Typography.Text
            type="secondary"
            className="user-roles-option-description"
          >
            {option.data.description}
          </Typography.Text>
        </div>
      )}
      popupMatchSelectWidth={280}
      className="user-roles-select"
    />
  );

  return (
    <FormModal
      open={open}
      icon={<SafetyCertificateOutlined />}
      title={user ? `Roles for ${user.name}` : "Roles"}
      description="A role decides what they can do. It can differ from branch to branch."
      okText="Save roles"
      saving={saving}
      onOk={handleOk}
      onCancel={onClose}
      width={620}
    >
      <Form
        form={form}
        name="userRoles"
        disabled={saving}
        className="user-roles-form"
      >
        <div className="user-roles-section">
          <div className="user-roles-section-head">
            <div className="user-roles-section-icon" aria-hidden="true">
              <GlobalOutlined />
            </div>
            <div className="user-roles-section-text">
              <Typography.Text strong>Every branch</Typography.Text>
              <Typography.Text
                type="secondary"
                className="user-roles-section-hint"
              >
                Applies in all branches, including ones added later.
              </Typography.Text>
            </div>
            <Form.Item name="global" noStyle>
              {roleSelect("No global role")}
            </Form.Item>
          </div>
        </div>

        <div className="user-roles-section">
          <div className="user-roles-section-head">
            <div className="user-roles-section-icon" aria-hidden="true">
              <ShopOutlined />
            </div>
            <div className="user-roles-section-text">
              <Typography.Text strong>Per branch</Typography.Text>
              <Typography.Text
                type="secondary"
                className="user-roles-section-hint"
              >
                Adds to the global role in that branch only.
              </Typography.Text>
            </div>
          </div>

          {companies.length === 0 ? (
            <Typography.Text type="secondary" className="user-roles-empty">
              There are no branches yet.
            </Typography.Text>
          ) : (
            companies.map((company) => (
              <div key={company.id} className="user-roles-company">
                <Typography.Text
                  type="secondary"
                  className="user-roles-company-name"
                >
                  {company.name}
                </Typography.Text>
                {company.branches.map((branch) => (
                  <div key={branch.id} className="user-roles-branch">
                    <Tag variant="filled" className="user-roles-code">
                      {branch.code}
                    </Tag>
                    <div className="user-roles-branch-name">
                      <Typography.Text ellipsis={{ tooltip: branch.name }}>
                        {branch.name}
                      </Typography.Text>
                      {branch.inactive && (
                        <Tag className="user-roles-inactive">Inactive</Tag>
                      )}
                    </div>
                    <Form.Item name={["branches", branch.id]} noStyle>
                      {roleSelect("No role")}
                    </Form.Item>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        {hasNoRoles && (
          <Alert
            type="warning"
            showIcon
            title="No roles"
            description={`${user?.name ?? "They"} can log in but won't be able to open anything.`}
          />
        )}
      </Form>
    </FormModal>
  );
};

export default UserRolesModal;
