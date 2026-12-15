import { createContext } from "react";
import type { MyBranch } from "../../interface/company.ts";

export interface BranchContextValue {
  // grouped by company in display order
  branches: MyBranch[];
  // sent as X-Branch-Id on every request, null if the user has none
  activeBranch: MyBranch | null;
  switchBranch: (branchId: string) => void;
}

export const BranchContext = createContext<BranchContextValue | null>(null);
