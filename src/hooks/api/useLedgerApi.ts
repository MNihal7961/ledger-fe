import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { LedgerQuery } from "../../interface/ledger.ts";
import * as ledgerService from "../../services/ledger.service.ts";
import { queryKeys } from "./queryKeys.ts";

/** Keeps the last page on screen while the next one loads. */
export const useAccountLedgerQuery = (
  accountId: string | null,
  query: LedgerQuery,
) =>
  useQuery({
    queryKey: queryKeys.accountLedger(accountId ?? "", query),
    queryFn: () => ledgerService.getAccountLedger(accountId ?? "", query),
    enabled: Boolean(accountId),
    placeholderData: keepPreviousData,
  });

export const usePartyLedgerQuery = (
  partyId: string | null,
  query: LedgerQuery,
) =>
  useQuery({
    queryKey: queryKeys.partyLedger(partyId ?? "", query),
    queryFn: () => ledgerService.getPartyLedger(partyId ?? "", query),
    enabled: Boolean(partyId),
    placeholderData: keepPreviousData,
  });
