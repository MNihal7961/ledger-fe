export interface Company {
  id: string;
  name: string;
  /** 2–10 letters or digits. Can't change after creation. */
  code: string;
  /** ISO currency code such as AED. Can't change after creation. */
  baseCurrency: string;
  trn: string;
  address: string;
  phone: string;
  email: string;
  isActive: boolean;
  /** "YYYY-MM-DD": vouchers dated on or before it can't be posted or edited. */
  lockDate: string | null;
  /** Drafts must be posted by someone other than their maker. */
  makerChecker: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  companyId: string;
  name: string;
  /** 2–5 letters or digits; goes into voucher numbers. Can't change after creation. */
  code: string;
  address: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A branch the logged-in user can switch to, from GET /branches/mine. */
export interface MyBranch {
  id: string;
  code: string;
  name: string;
  company: {
    id: string;
    code: string;
    name: string;
    baseCurrency: string;
    makerChecker: boolean;
  };
  roles: string[];
  /** Exactly what the server allows in this branch (global roles included). */
  permissions: string[];
}

export interface CompaniesResponse {
  companies: Company[];
}

export interface BranchesResponse {
  branches: Branch[];
}

export interface MyBranchesResponse {
  branches: MyBranch[];
}

export interface CreateCompanyRequest {
  name: string;
  code: string;
  baseCurrency?: string;
  trn?: string;
  address?: string;
  phone?: string;
  email?: string;
  makerChecker?: boolean;
}

export type UpdateCompanyRequest = Partial<
  Pick<
    Company,
    "name" | "trn" | "address" | "phone" | "email" | "isActive" | "makerChecker"
  >
>;

export interface CreateBranchRequest {
  name: string;
  code: string;
  address?: string;
  phone?: string;
}

export type UpdateBranchRequest = Partial<
  Pick<Branch, "name" | "address" | "phone" | "isActive">
>;
