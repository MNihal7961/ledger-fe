import type { Pagination } from "./user.ts";

export type AccountGroup =
  "asset" | "liability" | "equity" | "income" | "expense";

export interface Account {
  id: string;
  code: string;
  name: string;
  group: AccountGroup;
  normalBalance: "debit" | "credit";
  /** Set on the seeded accounts the posting rules use (CASH, SALES, …). */
  systemKey: string | null;
  isSystem: boolean;
  isCashBank: boolean;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAccountRequest {
  code: string;
  name: string;
  group: AccountGroup;
  isCashBank: boolean;
  description: string;
}

export type UpdateAccountRequest = Partial<
  Pick<Account, "name" | "group" | "isCashBank" | "description" | "isActive">
>;

export interface Tax {
  id: string;
  code: string;
  name: string;
  /** Percentage, e.g. 5. Never changes after creation. */
  rate: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaxRequest {
  code: string;
  name: string;
  rate: string;
}

export type UpdateTaxRequest = Partial<Pick<Tax, "name" | "isActive">>;

export type PartyType = "customer" | "supplier";

export interface Party {
  id: string;
  type: PartyType;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  trn: string;
  /** Set when created (the company's base currency by default); never changes. */
  currency: string;
  /** Decimal string with 2 places ("50000.00"); null = no limit. */
  creditLimit: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartyRequest {
  type: PartyType;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  trn: string;
  /** Leave out for the company's base currency. */
  currency?: string;
  creditLimit: string | null;
}

export type UpdatePartyRequest = Partial<
  Pick<
    Party,
    "name" | "email" | "phone" | "address" | "trn" | "creditLimit" | "isActive"
  >
>;

export interface Item {
  id: string;
  code: string;
  name: string;
  unit: string;
  /** Decimal string with 2 places ("125.50"). */
  price: string;
  tax: Pick<Tax, "id" | "code" | "name" | "rate"> | null;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemRequest {
  code: string;
  name: string;
  unit: string;
  price: string;
  taxId: string;
  description: string;
}

export type UpdateItemRequest = Partial<
  Omit<CreateItemRequest, "code"> & { isActive: boolean }
>;

export interface ListParams {
  search?: string;
  isActive?: boolean;
}

export interface PagedListParams extends ListParams {
  page: number;
  limit: number;
}

export interface ListPartiesParams extends PagedListParams {
  type: PartyType;
}

export interface AccountsResponse {
  accounts: Account[];
}

export interface TaxesResponse {
  taxes: Tax[];
}

export interface PartiesResponse {
  parties: Party[];
  pagination: Pagination;
}

export interface ItemsResponse {
  items: Item[];
  pagination: Pagination;
}
