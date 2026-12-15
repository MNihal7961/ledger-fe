import { useQueryClient, type Query } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type FC,
  type ReactNode,
} from "react";
import FullPageLoader from "../../components/common/FullPageLoader.tsx";
import { queryKeys } from "../../hooks/api/queryKeys.ts";
import { useMyBranchesQuery } from "../../hooks/api/useCompanyApi.ts";
import { onBranchRejected } from "../../services/api/apiClient.ts";
import { showSuccessToast } from "../../services/api/apiToasts.ts";
import { branchStore } from "../../services/api/branchStore.ts";
import { pickActiveBranch } from "../../utils/branches.ts";
import { useAuth } from "../auth/useAuth.ts";
import { BranchContext, type BranchContextValue } from "./BranchContext.ts";

// the branch list and admin screens, which the server checks globally, not per X-Branch-Id
const GLOBAL_QUERY_ROOTS = new Set<unknown>([
  "branches",
  "companies",
  "roles",
  "permissions",
  "users",
  "auditLogs",
]);
const isBranchScoped = (query: Query) =>
  !GLOBAL_QUERY_ROOTS.has(query.queryKey[0]);

// apiClient sends the active branch as X-Branch-Id; needs a logged-in user (inside ProtectedRoute)
const BranchProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const branchesQuery = useMyBranchesQuery();

  const [selectedId, setSelectedId] = useState<string | null>(() =>
    user ? branchStore.loadSaved(user.id) : null,
  );

  const branches = useMemo(
    () => branchesQuery.data ?? [],
    [branchesQuery.data],
  );
  const activeBranch = pickActiveBranch(branches, selectedId);
  const activeBranchId = activeBranch?.id ?? null;

  // a layout effect runs before children's queries fetch, so the first requests carry the header
  useLayoutEffect(() => {
    branchStore.set(activeBranchId);
  }, [activeBranchId]);

  // logged out: stop sending the header
  useEffect(() => () => branchStore.set(null), []);

  // the server refused our branch (deactivated or access removed), so reload the list
  // and pickActiveBranch falls back to another branch
  useEffect(
    () =>
      onBranchRejected(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.myBranches });
      }),
    [queryClient],
  );

  const switchBranch = useCallback(
    (branchId: string) => {
      const branch = branches.find((item) => item.id === branchId);
      if (!branch || branchId === activeBranchId) return;

      branchStore.set(branchId);
      if (user) branchStore.save(user.id, branchId);
      setSelectedId(branchId);
      // drop the old branch's data so none of it shows under the new one
      void queryClient.resetQueries({ predicate: isBranchScoped });
      showSuccessToast(`Switched to ${branch.name} (${branch.code})`);
    },
    [branches, activeBranchId, user, queryClient],
  );

  const value = useMemo<BranchContextValue>(
    () => ({ branches, activeBranch, switchBranch }),
    [branches, activeBranch, switchBranch],
  );

  // wait for the first list so pages never fetch without a branch
  // if it fails (apiClient shows the error), carry on with only global roles
  if (branchesQuery.isPending) return <FullPageLoader />;

  return <BranchContext value={value}>{children}</BranchContext>;
};

export default BranchProvider;
