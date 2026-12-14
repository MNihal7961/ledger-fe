import { CheckCircleOutlined, StopOutlined } from "@ant-design/icons";
import { useConfirmDialog } from "./useConfirmDialog.tsx";

interface ActiveToggleOptions {
  /** "Cash", "Al Noor Trading". */
  name: string;
  isActive: boolean;
  /** Saves the new state; the dialog's button spins until it settles. */
  onConfirm: (nextActive: boolean, successMessage: string) => Promise<unknown>;
}

/**
 * Asks before turning a master on or off. Masters are never deleted: an inactive
 * one stays in past vouchers and reports but can't be picked on new ones.
 */
export const useConfirmActiveToggle = () => {
  const confirm = useConfirmDialog();

  return ({ name, isActive, onConfirm }: ActiveToggleOptions) =>
    confirm(
      isActive
        ? {
            title: `Deactivate ${name}?`,
            content:
              "It stays on past vouchers and in reports, but can't be picked on new vouchers. You can activate it again at any time.",
            icon: <StopOutlined />,
            tone: "warning",
            okText: "Deactivate",
            onOk: () =>
              onConfirm(false, `${name} deactivated`).catch(() => undefined),
          }
        : {
            title: `Activate ${name}?`,
            content: "It can be picked on new vouchers again.",
            icon: <CheckCircleOutlined />,
            tone: "primary",
            okText: "Activate",
            onOk: () => onConfirm(true, `${name} activated`).catch(() => undefined),
          },
    );
};
