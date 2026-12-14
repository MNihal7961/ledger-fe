let activeBranchId: string | null = null;

const storageKey = (userId: string) => `ledger.activeBranch.${userId}`;

export const branchStore = {
  get: (): string | null => activeBranchId,

  set: (branchId: string | null): void => {
    activeBranchId = branchId;
  },

  loadSaved: (userId: string): string | null => {
    try {
      return localStorage.getItem(storageKey(userId));
    } catch {
      return null;
    }
  },

  save: (userId: string, branchId: string): void => {
    try {
      localStorage.setItem(storageKey(userId), branchId);
    } catch {
      // Not remembered across reloads; nothing else depends on it.
    }
  },
};
