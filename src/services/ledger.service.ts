import type {
  AccountLedger,
  LedgerQuery,
  PartyLedger,
} from "../interface/ledger.ts";
import { apiClient } from "./api/apiClient.ts";

// read only: posted vouchers write the ledger, nothing else does
class LedgerService {
  async getAccountLedger(accountId: string, params: LedgerQuery) {
    const response = await apiClient.get<AccountLedger>(
      `/ledgers/accounts/${accountId}`,
      { params },
    );
    return response.data;
  }

  async getPartyLedger(partyId: string, params: LedgerQuery) {
    const response = await apiClient.get<PartyLedger>(
      `/ledgers/parties/${partyId}`,
      { params },
    );
    return response.data;
  }
}

const ledgerService = new LedgerService();

export default ledgerService;
