import { useBranch } from "../context/branch/useBranch.ts";

// from the active branch's company: base currency and whether drafts need a checker
export const useCompanySettings = () => {
  const { activeBranch } = useBranch();
  return {
    baseCurrency: activeBranch?.company.baseCurrency ?? "AED",
    makerChecker: activeBranch?.company.makerChecker ?? false,
  };
};
