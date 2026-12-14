import dayjs, { type Dayjs } from "dayjs";
import { useMemo } from "react";
import { toDayjs } from "../utils/calendarDate.ts";
import { useFinancialYearsQuery } from "./api/usePeriodApi.ts";

/**
 * Date-range shortcuts an accountant asks for most: each recent financial year,
 * this month and last month. Financial years only for people who may see them.
 */
export const useRangePresets = (withYears: boolean) => {
  const years = useFinancialYearsQuery(withYears);
  return useMemo(() => {
    const today = dayjs();
    const lastMonth = today.subtract(1, "month");
    return [
      ...(years.data ?? []).slice(0, 3).map((year) => ({
        label: `FY ${year.code}`,
        value: [toDayjs(year.startDate), toDayjs(year.endDate)] as [
          Dayjs,
          Dayjs,
        ],
      })),
      {
        label: "This month",
        value: [today.startOf("month"), today.endOf("month")] as [Dayjs, Dayjs],
      },
      {
        label: "Last month",
        value: [lastMonth.startOf("month"), lastMonth.endOf("month")] as [
          Dayjs,
          Dayjs,
        ],
      },
    ];
  }, [years.data]);
};
