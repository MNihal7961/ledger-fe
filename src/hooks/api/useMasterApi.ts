import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  CreateAccountRequest,
  CreateItemRequest,
  CreatePartyRequest,
  CreateTaxRequest,
  ListPartiesParams,
  PagedListParams,
  UpdateAccountRequest,
  UpdateItemRequest,
  UpdatePartyRequest,
  UpdateTaxRequest,
} from "../../interface/master.ts";
import * as masterService from "../../services/master.service.ts";
import { queryKeys } from "./queryKeys.ts";

interface UpdateVariables<T> {
  id: string;
  input: T;
  /** Toast text instead of "… updated", e.g. "Cash deactivated". */
  successMessage?: string;
}

const useInvalidate = (queryKey: readonly unknown[]) => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey });
};

// ---- Chart of accounts (the whole list: a company has tens of accounts, not thousands) ----

export const useAccountsQuery = () =>
  useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => masterService.listAccounts(),
  });

export const useCreateAccountMutation = () => {
  const invalidate = useInvalidate(queryKeys.accounts);
  return useMutation({
    mutationFn: (input: CreateAccountRequest) =>
      masterService.createAccount(input),
    onSuccess: invalidate,
  });
};

export const useUpdateAccountMutation = () => {
  const invalidate = useInvalidate(queryKeys.accounts);
  return useMutation({
    mutationFn: ({
      id,
      input,
      successMessage,
    }: UpdateVariables<UpdateAccountRequest>) =>
      masterService.updateAccount(id, input, successMessage),
    onSuccess: invalidate,
  });
};

// ---- Taxes ----

export const useTaxesQuery = () =>
  useQuery({
    queryKey: queryKeys.taxes,
    queryFn: () => masterService.listTaxes(),
  });

export const useCreateTaxMutation = () => {
  const invalidate = useInvalidate(queryKeys.taxes);
  return useMutation({
    mutationFn: (input: CreateTaxRequest) => masterService.createTax(input),
    onSuccess: invalidate,
  });
};

export const useUpdateTaxMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
      successMessage,
    }: UpdateVariables<UpdateTaxRequest>) =>
      masterService.updateTax(id, input, successMessage),
    // Items show their tax's name, so reload them too.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.taxes }),
        queryClient.invalidateQueries({ queryKey: queryKeys.items }),
      ]),
  });
};

// ---- Customers and suppliers (paged on the server) ----

export const usePartiesQuery = (params: ListPartiesParams) =>
  useQuery({
    queryKey: queryKeys.partyList(params),
    queryFn: () => masterService.listParties(params),
    placeholderData: keepPreviousData,
  });

export const useCreatePartyMutation = () => {
  const invalidate = useInvalidate(queryKeys.parties);
  return useMutation({
    mutationFn: (input: CreatePartyRequest) => masterService.createParty(input),
    onSuccess: invalidate,
  });
};

export const useUpdatePartyMutation = () => {
  const invalidate = useInvalidate(queryKeys.parties);
  return useMutation({
    mutationFn: ({
      id,
      input,
      successMessage,
    }: UpdateVariables<UpdatePartyRequest>) =>
      masterService.updateParty(id, input, successMessage),
    onSuccess: invalidate,
  });
};

// ---- Items (paged on the server) ----

export const useItemsQuery = (params: PagedListParams) =>
  useQuery({
    queryKey: queryKeys.itemList(params),
    queryFn: () => masterService.listItems(params),
    placeholderData: keepPreviousData,
  });

export const useCreateItemMutation = () => {
  const invalidate = useInvalidate(queryKeys.items);
  return useMutation({
    mutationFn: (input: CreateItemRequest) => masterService.createItem(input),
    onSuccess: invalidate,
  });
};

export const useUpdateItemMutation = () => {
  const invalidate = useInvalidate(queryKeys.items);
  return useMutation({
    mutationFn: ({
      id,
      input,
      successMessage,
    }: UpdateVariables<UpdateItemRequest>) =>
      masterService.updateItem(id, input, successMessage),
    onSuccess: invalidate,
  });
};
