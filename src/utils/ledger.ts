import type { Balance } from "../interface/ledger.ts";
import type { CalendarDate } from "../interface/period.ts";
import { formatAmount } from "./money.ts";

/** "566.83 Dr"; a zero balance has no side: "0.00". */
export const balanceLabel = (balance: Balance): string =>
  balance.side
    ? `${formatAmount(balance.amount)} ${balance.side}`
    : formatAmount(balance.amount);

/** A ledger page's choices, kept in the address so a statement can be linked to. */
export interface LedgerSearch {
  /** The account or party. */
  id: string | null;
  from: CalendarDate | null;
  to: CalendarDate | null;
  page: number;
}

const isCalendarDate = (value: string | null): value is CalendarDate => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/** What the address asks for; anything the server would refuse is dropped. */
export const readLedgerSearch = (params: URLSearchParams): LedgerSearch => {
  const from = params.get("from");
  const to = params.get("to");
  const page = Number(params.get("page"));
  const validFrom = isCalendarDate(from) ? from : null;
  const validTo =
    isCalendarDate(to) && (!validFrom || to >= validFrom) ? to : null;
  return {
    id: params.get("id") || null,
    from: validFrom,
    to: validTo,
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
};

/** The address for a ledger page's choices; leaves out what isn't set. */
export const ledgerSearch = ({ id, from, to, page }: LedgerSearch): string => {
  const params = new URLSearchParams();
  if (id) params.set("id", id);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (page > 1) params.set("page", String(page));
  return params.toString();
};
