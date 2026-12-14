import type {
  Account,
  AccountsResponse,
  CreateAccountRequest,
  CreateItemRequest,
  CreatePartyRequest,
  CreateTaxRequest,
  Item,
  ItemsResponse,
  ListParams,
  ListPartiesParams,
  PagedListParams,
  PartiesResponse,
  Party,
  Tax,
  TaxesResponse,
  UpdateAccountRequest,
  UpdateItemRequest,
  UpdatePartyRequest,
  UpdateTaxRequest,
} from "../interface/master.ts";
import { apiClient } from "./api/apiClient.ts";

// Masters belong to the company of the active branch: apiClient sends X-Branch-Id
// and the server picks the company from it.

// ---- Chart of accounts ----

export const listAccounts = async (
  params: ListParams = {},
): Promise<Account[]> => {
  const { data } = await apiClient.get<AccountsResponse>("/accounts", {
    params,
  });
  return data.accounts;
};

export const createAccount = async (
  input: CreateAccountRequest,
): Promise<Account> => {
  const { data } = await apiClient.post<Account>("/accounts", input, {
    successMessage: "Account created",
  });
  return data;
};

export const updateAccount = async (
  id: string,
  input: UpdateAccountRequest,
  successMessage = "Account updated",
): Promise<Account> => {
  const { data } = await apiClient.patch<Account>(`/accounts/${id}`, input, {
    successMessage,
  });
  return data;
};

// ---- Taxes ----

export const listTaxes = async (params: ListParams = {}): Promise<Tax[]> => {
  const { data } = await apiClient.get<TaxesResponse>("/taxes", { params });
  return data.taxes;
};

export const createTax = async (input: CreateTaxRequest): Promise<Tax> => {
  const { data } = await apiClient.post<Tax>("/taxes", input, {
    successMessage: "Tax created",
  });
  return data;
};

export const updateTax = async (
  id: string,
  input: UpdateTaxRequest,
  successMessage = "Tax updated",
): Promise<Tax> => {
  const { data } = await apiClient.patch<Tax>(`/taxes/${id}`, input, {
    successMessage,
  });
  return data;
};

// ---- Customers and suppliers ----

export const listParties = async (
  params: ListPartiesParams,
): Promise<PartiesResponse> => {
  const { data } = await apiClient.get<PartiesResponse>("/parties", { params });
  return data;
};

export const createParty = async (
  input: CreatePartyRequest,
): Promise<Party> => {
  const { data } = await apiClient.post<Party>("/parties", input, {
    successMessage:
      input.type === "customer" ? "Customer created" : "Supplier created",
  });
  return data;
};

export const updateParty = async (
  id: string,
  input: UpdatePartyRequest,
  successMessage = "Details updated",
): Promise<Party> => {
  const { data } = await apiClient.patch<Party>(`/parties/${id}`, input, {
    successMessage,
  });
  return data;
};

// ---- Items ----

export const listItems = async (
  params: PagedListParams,
): Promise<ItemsResponse> => {
  const { data } = await apiClient.get<ItemsResponse>("/items", { params });
  return data;
};

export const createItem = async (input: CreateItemRequest): Promise<Item> => {
  const { data } = await apiClient.post<Item>("/items", input, {
    successMessage: "Item created",
  });
  return data;
};

export const updateItem = async (
  id: string,
  input: UpdateItemRequest,
  successMessage = "Item updated",
): Promise<Item> => {
  const { data } = await apiClient.patch<Item>(`/items/${id}`, input, {
    successMessage,
  });
  return data;
};
