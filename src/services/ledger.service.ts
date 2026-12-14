import type {
  AccountLedger,
  LedgerQuery,
  PartyLedger,
} from "../interface/ledger.ts";
import { apiClient } from "./api/apiClient.ts";

// Read only: posted vouchers write the ledger, nothing else does.

export const getAccountLedger = async (
  accountId: string,
  params: LedgerQuery,
): Promise<AccountLedger> => {
  const { data } = await apiClient.get<AccountLedger>(
    `/ledgers/accounts/${accountId}`,
    { params },
  );
  return data;
};

export const getPartyLedger = async (
  partyId: string,
  params: LedgerQuery,
): Promise<PartyLedger> => {
  const { data } = await apiClient.get<PartyLedger>(
    `/ledgers/parties/${partyId}`,
    { params },
  );
  return data;
};
