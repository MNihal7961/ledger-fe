import type { FormRule } from "antd";

export const PASSWORD_REQUIREMENTS: {
  label: string;
  test: (value: string) => boolean;
}[] = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { label: "A number", test: (value) => /[0-9]/.test(value) },
  { label: "A special character", test: (value) => /[^A-Za-z0-9]/.test(value) },
];

export const passwordRules = (requiredMessage: string): FormRule[] => [
  { required: true, message: requiredMessage },
  {
    validator: (_, value?: string) =>
      !value || PASSWORD_REQUIREMENTS.every(({ test }) => test(value))
        ? Promise.resolve()
        : Promise.reject(new Error("Meet every requirement below")),
  },
  {
    validator: (_, value?: string) =>
      !value || new TextEncoder().encode(value).length <= 72
        ? Promise.resolve()
        : Promise.reject(new Error("Password is too long")),
  },
];
