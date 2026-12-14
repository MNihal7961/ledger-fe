import type { FormInstance } from "antd";
import type { FieldErrors } from "../interface/api.ts";

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** How every form scrolls to an error: smoothly, into the middle of the view. */
export const errorScrollOptions = (): ScrollIntoViewOptions => ({
  behavior: prefersReducedMotion() ? "auto" : "smooth",
  block: "center",
});

/** Scrolls to the first field, in the form's order, that has an error. */
export const scrollToFirstError = (form: FormInstance): void => {
  const first = form.getFieldsError().find((field) => field.errors.length > 0);
  if (first) form.scrollToField(first.name, errorScrollOptions());
};

/** form.validateFields(), scrolling to the first error when it fails. */
export const validateForm = async <T>(form: FormInstance<T>): Promise<T> => {
  try {
    return await form.validateFields();
  } catch (error) {
    scrollToFirstError(form);
    throw error;
  }
};

/** Shows a server's field errors under their fields and scrolls to the first. */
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
  if (matched.length > 0) scrollToFirstError(form);
  return matched.length > 0;
};
