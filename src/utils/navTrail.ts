interface TrailLink {
  path: string;
  label: string;
  section?: { label: string };
}

/**
 * The breadcrumb for a page: its menu section, then the menu page it is on or under
 * (the longest matching path, so a voucher opens under its type). Empty when the
 * page isn't in the menu.
 */
export const navTrail = (pathname: string, links: TrailLink[]): string[] => {
  const match = links
    .filter((link) =>
      link.path === "/"
        ? pathname === "/"
        : pathname === link.path || pathname.startsWith(`${link.path}/`),
    )
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!match) return [];
  return match.section ? [match.section.label, match.label] : [match.label];
};
