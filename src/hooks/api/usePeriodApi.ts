import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CalendarDate,
  CreateFinancialYearRequest,
  UpdateFinancialYearRequest,
} from "../../interface/period.ts";
import * as periodService from "../../services/period.service.ts";
import { queryKeys } from "./queryKeys.ts";

export const useFinancialYearsQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.financialYears,
    queryFn: periodService.listFinancialYears,
    enabled,
  });

export const useLockDateQuery = (enabled = true) =>
  useQuery({
    queryKey: queryKeys.lockDate,
    queryFn: periodService.getLockDate,
    enabled,
  });

/** Whether a voucher dated `date` can be posted; idle while there's no date. */
export const usePeriodCheckQuery = (date: CalendarDate | null) =>
  useQuery({
    queryKey: queryKeys.periodCheck(date ?? ""),
    queryFn: () => periodService.checkDate(date as CalendarDate),
    enabled: Boolean(date),
  });

// Years and the lock date together decide every check, so a change to either
// reloads both.
const useInvalidatePeriods = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.financialYears }),
      queryClient.invalidateQueries({ queryKey: queryKeys.periods }),
      queryClient.invalidateQueries({ queryKey: ["vouchers", "next-number"] }),
    ]);
};

export const useCreateFinancialYearMutation = () => {
  const invalidate = useInvalidatePeriods();
  return useMutation({
    mutationFn: (input: CreateFinancialYearRequest) =>
      periodService.createFinancialYear(input),
    onSuccess: invalidate,
  });
};

export const useUpdateFinancialYearMutation = () => {
  const invalidate = useInvalidatePeriods();
  return useMutation({
    mutationFn: ({
      id,
      input,
      successMessage,
    }: {
      id: string;
      input: UpdateFinancialYearRequest;
      successMessage?: string;
    }) => periodService.updateFinancialYear(id, input, successMessage),
    onSuccess: invalidate,
  });
};

export const useSetLockDateMutation = () => {
  const queryClient = useQueryClient();
  const invalidate = useInvalidatePeriods();
  return useMutation({
    mutationFn: (lockDate: CalendarDate | null) =>
      periodService.setLockDate(lockDate),
    // The company detail shows the lock date too.
    onSuccess: () =>
      Promise.all([
        invalidate(),
        queryClient.invalidateQueries({ queryKey: queryKeys.companies }),
      ]),
  });
};
