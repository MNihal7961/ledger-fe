import { CheckCircleOutlined, StopOutlined } from "@ant-design/icons";
import {
  useUpdateBranchMutation,
  useUpdateCompanyMutation,
} from "../../hooks/api/useCompanyApi.ts";
import { useConfirmDialog } from "../../hooks/useConfirmDialog.tsx";
import type { Branch, Company } from "../../interface/company.ts";

// Nothing is ever deleted: companies and branches are switched off and on.
// Returning the promise keeps OK loading; apiClient already toasts errors.

export const useConfirmCompanyStatus = () => {
  const confirm = useConfirmDialog();
  const update = useUpdateCompanyMutation();

  return (company: Company) => {
    const activate = !company.isActive;
    confirm({
      tone: activate ? "primary" : "danger",
      icon: activate ? <CheckCircleOutlined /> : <StopOutlined />,
      title: activate
        ? `Activate ${company.name}?`
        : `Deactivate ${company.name}?`,
      content: activate
        ? "Its active branches become available again."
        : "All of its branches become unavailable: nobody can work in them until it's activated again. Nothing is deleted.",
      okText: activate ? "Activate" : "Deactivate",
      onOk: () =>
        update
          .mutateAsync({
            companyId: company.id,
            input: { isActive: activate },
          })
          .catch(() => undefined),
    });
  };
};

export const useConfirmBranchStatus = () => {
  const confirm = useConfirmDialog();
  const update = useUpdateBranchMutation();

  return (branch: Branch) => {
    const activate = !branch.isActive;
    confirm({
      tone: activate ? "primary" : "danger",
      icon: activate ? <CheckCircleOutlined /> : <StopOutlined />,
      title: activate
        ? `Activate ${branch.name} (${branch.code})?`
        : `Deactivate ${branch.name} (${branch.code})?`,
      content: activate
        ? "Users with a role in it can switch to it and work in it again."
        : "Nobody can work in this branch until it's activated again. Its vouchers and history are kept.",
      okText: activate ? "Activate" : "Deactivate",
      onOk: () =>
        update
          .mutateAsync({ branchId: branch.id, input: { isActive: activate } })
          .catch(() => undefined),
    });
  };
};
