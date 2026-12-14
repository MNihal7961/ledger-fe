import type {
  Branch,
  BranchesResponse,
  CompaniesResponse,
  Company,
  CreateBranchRequest,
  CreateCompanyRequest,
  MyBranch,
  MyBranchesResponse,
  UpdateBranchRequest,
  UpdateCompanyRequest,
} from "../interface/company.ts";
import { apiClient } from "./api/apiClient.ts";

export const listCompanies = async (): Promise<Company[]> => {
  const { data } = await apiClient.get<CompaniesResponse>("/companies");
  return data.companies;
};

export const getCompany = async (companyId: string): Promise<Company> => {
  const { data } = await apiClient.get<Company>(`/companies/${companyId}`);
  return data;
};

export const createCompany = async (
  input: CreateCompanyRequest,
): Promise<Company> => {
  const { data } = await apiClient.post<Company>("/companies", input, {
    successMessage: "Company created",
  });
  return data;
};

export const updateCompany = async (
  companyId: string,
  input: UpdateCompanyRequest,
): Promise<Company> => {
  const { data } = await apiClient.patch<Company>(
    `/companies/${companyId}`,
    input,
    { successMessage: "Company updated" },
  );
  return data;
};

export const listBranches = async (companyId: string): Promise<Branch[]> => {
  const { data } = await apiClient.get<BranchesResponse>(
    `/companies/${companyId}/branches`,
  );
  return data.branches;
};

export const createBranch = async (
  companyId: string,
  input: CreateBranchRequest,
): Promise<Branch> => {
  const { data } = await apiClient.post<Branch>(
    `/companies/${companyId}/branches`,
    input,
    { successMessage: "Branch created" },
  );
  return data;
};

export const updateBranch = async (
  branchId: string,
  input: UpdateBranchRequest,
): Promise<Branch> => {
  const { data } = await apiClient.patch<Branch>(
    `/branches/${branchId}`,
    input,
    { successMessage: "Branch updated" },
  );
  return data;
};

/** Branches the user can switch to, with their roles and permissions in each. */
export const getMyBranches = async (): Promise<MyBranch[]> => {
  const { data } = await apiClient.get<MyBranchesResponse>("/branches/mine");
  return data.branches;
};
