import type {
  CalendarDate,
  CreateFinancialYearRequest,
  FinancialYear,
  FinancialYearsResponse,
  LockDateResponse,
  PeriodCheck,
  UpdateFinancialYearRequest,
} from "../interface/period.ts";
import { apiClient } from "./api/apiClient.ts";

// Financial years and the lock date belong to the active branch's company.

export const listFinancialYears = async (): Promise<FinancialYear[]> => {
  const { data } =
    await apiClient.get<FinancialYearsResponse>("/financial-years");
  return data.financialYears;
};

export const createFinancialYear = async (
  input: CreateFinancialYearRequest,
): Promise<FinancialYear> => {
  const { data } = await apiClient.post<FinancialYear>(
    "/financial-years",
    input,
    {
      successMessage: "Financial year created",
    },
  );
  return data;
};

export const updateFinancialYear = async (
  id: string,
  input: UpdateFinancialYearRequest,
  successMessage = "Financial year updated",
): Promise<FinancialYear> => {
  const { data } = await apiClient.patch<FinancialYear>(
    `/financial-years/${id}`,
    input,
    { successMessage },
  );
  return data;
};

export const getLockDate = async (): Promise<CalendarDate | null> => {
  const { data } = await apiClient.get<LockDateResponse>("/periods/lock-date");
  return data.lockDate;
};

export const setLockDate = async (
  lockDate: CalendarDate | null,
): Promise<CalendarDate | null> => {
  const { data } = await apiClient.put<LockDateResponse>(
    "/periods/lock-date",
    { lockDate },
    { successMessage: lockDate ? "Lock date saved" : "Lock date removed" },
  );
  return data.lockDate;
};

export const checkDate = async (date: CalendarDate): Promise<PeriodCheck> => {
  // Silent: the caller shows the result (and any error) in place.
  const { data } = await apiClient.get<PeriodCheck>("/periods/check", {
    params: { date },
    silent: true,
  });
  return data;
};
