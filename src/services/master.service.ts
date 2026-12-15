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

// masters belong to the active branch's company: the server picks it from X-Branch-Id
class MasterService {
  async listAccounts(params: ListParams = {}) {
    const response = await apiClient.get<AccountsResponse>("/accounts", {
      params,
    });
    return response.data.accounts;
  }

  async createAccount(input: CreateAccountRequest) {
    const response = await apiClient.post<Account>("/accounts", input, {
      successMessage: "Account created",
    });
    return response.data;
  }

  async updateAccount(
    id: string,
    input: UpdateAccountRequest,
    successMessage = "Account updated",
  ) {
    const response = await apiClient.patch<Account>(`/accounts/${id}`, input, {
      successMessage,
    });
    return response.data;
  }

  async listTaxes(params: ListParams = {}) {
    const response = await apiClient.get<TaxesResponse>("/taxes", { params });
    return response.data.taxes;
  }

  async createTax(input: CreateTaxRequest) {
    const response = await apiClient.post<Tax>("/taxes", input, {
      successMessage: "Tax created",
    });
    return response.data;
  }

  async updateTax(
    id: string,
    input: UpdateTaxRequest,
    successMessage = "Tax updated",
  ) {
    const response = await apiClient.patch<Tax>(`/taxes/${id}`, input, {
      successMessage,
    });
    return response.data;
  }

  async listParties(params: ListPartiesParams) {
    const response = await apiClient.get<PartiesResponse>("/parties", {
      params,
    });
    return response.data;
  }

  async createParty(input: CreatePartyRequest) {
    const response = await apiClient.post<Party>("/parties", input, {
      successMessage:
        input.type === "customer" ? "Customer created" : "Supplier created",
    });
    return response.data;
  }

  async updateParty(
    id: string,
    input: UpdatePartyRequest,
    successMessage = "Details updated",
  ) {
    const response = await apiClient.patch<Party>(`/parties/${id}`, input, {
      successMessage,
    });
    return response.data;
  }

  async listItems(params: PagedListParams) {
    const response = await apiClient.get<ItemsResponse>("/items", { params });
    return response.data;
  }

  async createItem(input: CreateItemRequest) {
    const response = await apiClient.post<Item>("/items", input, {
      successMessage: "Item created",
    });
    return response.data;
  }

  async updateItem(
    id: string,
    input: UpdateItemRequest,
    successMessage = "Item updated",
  ) {
    const response = await apiClient.patch<Item>(`/items/${id}`, input, {
      successMessage,
    });
    return response.data;
  }
}

const masterService = new MasterService();

export default masterService;
