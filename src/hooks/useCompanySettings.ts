import { useBranch } from "../context/branch/useBranch.ts";

/** The active branch's company: its base currency and whether drafts need a checker. */
export const useCompanySettings = () => {
  const { activeBranch } = useBranch();
  return {
    baseCurrency: activeBranch?.company.baseCurrency ?? "AED",
    makerChecker: activeBranch?.company.makerChecker ?? false,
  };
};
