import type {
  Branch,
  BranchesResponse,
  CompaniesResponse,
  Company,
  CreateBranchRequest,
  CreateCompanyRequest,
  MyBranchesResponse,
  UpdateBranchRequest,
  UpdateCompanyRequest,
} from "../interface/company.ts";
import { apiClient } from "./api/apiClient.ts";

class CompanyService {
  async listCompanies() {
    const response = await apiClient.get<CompaniesResponse>("/companies");
    return response.data.companies;
  }

  async getCompany(companyId: string) {
    const response = await apiClient.get<Company>(`/companies/${companyId}`);
    return response.data;
  }

  async createCompany(input: CreateCompanyRequest) {
    const response = await apiClient.post<Company>("/companies", input, {
      successMessage: "Company created",
    });
    return response.data;
  }

  async updateCompany(companyId: string, input: UpdateCompanyRequest) {
    const response = await apiClient.patch<Company>(
      `/companies/${companyId}`,
      input,
      { successMessage: "Company updated" },
    );
    return response.data;
  }

  async listBranches(companyId: string) {
    const response = await apiClient.get<BranchesResponse>(
      `/companies/${companyId}/branches`,
    );
    return response.data.branches;
  }

  async createBranch(companyId: string, input: CreateBranchRequest) {
    const response = await apiClient.post<Branch>(
      `/companies/${companyId}/branches`,
      input,
      { successMessage: "Branch created" },
    );
    return response.data;
  }

  async updateBranch(branchId: string, input: UpdateBranchRequest) {
    const response = await apiClient.patch<Branch>(
      `/branches/${branchId}`,
      input,
      { successMessage: "Branch updated" },
    );
    return response.data;
  }

  // branches the user can switch to, with their roles and permissions in each
  async getMyBranches() {
    const response = await apiClient.get<MyBranchesResponse>("/branches/mine");
    return response.data.branches;
  }
}

const companyService = new CompanyService();

export default companyService;
