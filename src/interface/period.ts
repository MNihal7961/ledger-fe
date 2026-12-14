/** Calendar dates are "YYYY-MM-DD" both ways, so a time zone never moves a day. */
export type CalendarDate = string;

export interface FinancialYear {
  id: string;
  /** Goes into voucher numbers: DXB-SI-2026-00001. Never changes. */
  code: string;
  name: string;
  startDate: CalendarDate;
  endDate: CalendarDate;
  /** Closed years block posting and editing; they can be reopened. */
  isClosed: boolean;
  /** Today falls inside it. */
  isCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialYearsResponse {
  financialYears: FinancialYear[];
}

export interface CreateFinancialYearRequest {
  code: string;
  name?: string;
  startDate: CalendarDate;
  endDate: CalendarDate;
}

export interface UpdateFinancialYearRequest {
  name?: string;
  isClosed?: boolean;
}

export interface LockDateResponse {
  lockDate: CalendarDate | null;
}

export type PeriodProblem =
  "PERIOD_LOCKED" | "NO_FINANCIAL_YEAR" | "FINANCIAL_YEAR_CLOSED";

/** GET /periods/check: can a voucher dated `date` be posted or edited? */
export interface PeriodCheck {
  date: CalendarDate;
  postingAllowed: boolean;
  reason: PeriodProblem | null;
  message: string | null;
  financialYear: FinancialYear | null;
}
