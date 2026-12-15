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

// financial years and the lock date belong to the active branch's company
class PeriodService {
  async listFinancialYears() {
    const response =
      await apiClient.get<FinancialYearsResponse>("/financial-years");
    return response.data.financialYears;
  }

  async createFinancialYear(input: CreateFinancialYearRequest) {
    const response = await apiClient.post<FinancialYear>(
      "/financial-years",
      input,
      { successMessage: "Financial year created" },
    );
    return response.data;
  }

  async updateFinancialYear(
    id: string,
    input: UpdateFinancialYearRequest,
    successMessage = "Financial year updated",
  ) {
    const response = await apiClient.patch<FinancialYear>(
      `/financial-years/${id}`,
      input,
      { successMessage },
    );
    return response.data;
  }

  async getLockDate() {
    const response =
      await apiClient.get<LockDateResponse>("/periods/lock-date");
    return response.data.lockDate;
  }

  async setLockDate(lockDate: CalendarDate | null) {
    const response = await apiClient.put<LockDateResponse>(
      "/periods/lock-date",
      { lockDate },
      { successMessage: lockDate ? "Lock date saved" : "Lock date removed" },
    );
    return response.data.lockDate;
  }

  // silent: the caller shows the result, and any error, in place
  async checkDate(date: CalendarDate) {
    const response = await apiClient.get<PeriodCheck>("/periods/check", {
      params: { date },
      silent: true,
    });
    return response.data;
  }
}

const periodService = new PeriodService();

export default periodService;
