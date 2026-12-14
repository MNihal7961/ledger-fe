import { createContext } from "react";
import type { MyBranch } from "../../interface/company.ts";

export interface BranchContextValue {
  /** Branches the user can switch to, grouped by company in display order. */
  branches: MyBranch[];
  /** The branch every request acts on (sent as X-Branch-Id). Null if the user has none. */
  activeBranch: MyBranch | null;
  switchBranch: (branchId: string) => void;
}

export const BranchContext = createContext<BranchContextValue | null>(null);
