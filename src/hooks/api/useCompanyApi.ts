import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateBranchRequest,
  CreateCompanyRequest,
  UpdateBranchRequest,
  UpdateCompanyRequest,
} from "../../interface/company.ts";
import * as companyService from "../../services/company.service.ts";
import { queryKeys } from "./queryKeys.ts";

export const useMyBranchesQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.myBranches,
    queryFn: companyService.getMyBranches,
    enabled,
  });

export const useCompaniesQuery = () =>
  useQuery({
    queryKey: queryKeys.companies,
    queryFn: companyService.listCompanies,
  });

export const useCompanyQuery = (companyId: string) =>
  useQuery({
    queryKey: queryKeys.company(companyId),
    queryFn: () => companyService.getCompany(companyId),
  });

export const useCompanyBranchesQuery = (companyId: string) =>
  useQuery({
    queryKey: queryKeys.companyBranches(companyId),
    queryFn: () => companyService.listBranches(companyId),
  });

/**
 * After any company or branch change: reload the company lists, and the branch
 * switcher too, since a new or deactivated branch changes what it offers.
 */
const useInvalidateCompanies = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.companies }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myBranches }),
    ]);
};

export const useCreateCompanyMutation = () => {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: (input: CreateCompanyRequest) =>
      companyService.createCompany(input),
    onSuccess: invalidate,
  });
};

export const useUpdateCompanyMutation = () => {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({
      companyId,
      input,
    }: {
      companyId: string;
      input: UpdateCompanyRequest;
    }) => companyService.updateCompany(companyId, input),
    onSuccess: invalidate,
  });
};

export const useCreateBranchMutation = (companyId: string) => {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: (input: CreateBranchRequest) =>
      companyService.createBranch(companyId, input),
    onSuccess: invalidate,
  });
};

export const useUpdateBranchMutation = () => {
  const invalidate = useInvalidateCompanies();
  return useMutation({
    mutationFn: ({
      branchId,
      input,
    }: {
      branchId: string;
      input: UpdateBranchRequest;
    }) => companyService.updateBranch(branchId, input),
    onSuccess: invalidate,
  });
};
