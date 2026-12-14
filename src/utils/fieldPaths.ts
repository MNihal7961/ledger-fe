// The server reports field errors with dotted paths ("lines.1.itemId"); antd forms
// name fields with arrays (["lines", 1, "itemId"]).

export type NamePath = (string | number)[];

export const toNamePath = (path: string): NamePath =>
  path.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));

/**
 * Splits a server error's fields into those the form has a field for and the rest
 * (such as "lines" or "entries" as a whole), which need a message of their own.
 */
export const splitFieldErrors = (
  fields: Record<string, string>,
  isField: (path: NamePath) => boolean,
  format: (message: string) => string = (message) => message,
) => {
  const onFields: { name: NamePath; errors: string[] }[] = [];
  const other: string[] = [];
  for (const [path, message] of Object.entries(fields)) {
    const name = toNamePath(path);
    if (isField(name)) onFields.push({ name, errors: [format(message)] });
    else other.push(format(message));
  }
  return { onFields, other };
};
