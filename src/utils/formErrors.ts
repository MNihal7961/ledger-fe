import type { FormInstance } from "antd";
import type { FieldErrors } from "../interface/api.ts";

export const applyFieldErrors = <T extends object>(
  form: FormInstance<T>,
  fields: FieldErrors,
  names: readonly (keyof T & string)[],
): boolean => {
  const matched = names.filter((name) => fields[name]);
  form.setFields(
    matched.map((name) => ({ name, errors: [fields[name]] })) as Parameters<
      typeof form.setFields
    >[0],
  );
  return matched.length > 0;
};
