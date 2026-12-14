import type { MyBranch } from "../interface/company.ts";

export const pickActiveBranch = (
  branches: MyBranch[],
  savedId: string | null,
): MyBranch | null =>
  branches.find((branch) => branch.id === savedId) ?? branches[0] ?? null;
