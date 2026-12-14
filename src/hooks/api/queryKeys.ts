export const queryKeys = {
  myBranches: ["branches", "mine"] as const,
  companies: ["companies"] as const,
  company: (companyId: string) => ["companies", companyId] as const,
  companyBranches: (companyId: string) =>
    ["companies", companyId, "branches"] as const,
};
