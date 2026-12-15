import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { DashboardMonth } from "../interface/report.ts";
import {
  ageingSegments,
  changeTone,
  compactAmount,
  formatChange,
  hasActivity,
  monthLabel,
  monthOnMonth,
  monthSeries,
} from "./dashboard.ts";

const month = (
  key: string,
  values: Partial<Omit<DashboardMonth, "month">> = {},
): DashboardMonth => ({
  month: key,
  income: "0.00",
  expenses: "0.00",
  netProfit: "0.00",
  cashIn: "0.00",
  cashOut: "0.00",
  cashBalance: "0.00",
  ...values,
});

describe("monthLabel", () => {
  test("short and long names for a YYYY-MM key", () => {
    assert.equal(monthLabel("2026-03", "short"), "Mar");
    assert.equal(monthLabel("2026-12", "long"), "December 2026");
  });

  test("leaves a key it can't read as it is", () => {
    assert.equal(monthLabel("nope", "short"), "nope");
  });
});

describe("monthSeries", () => {
  test("turns the API's amount strings into numbers for the chart geometry", () => {
    const [row] = monthSeries([
      month("2026-11", {
        income: "1250.50",
        expenses: "-74.01",
        cashBalance: "16498.50",
      }),
    ]);
    assert.equal(row?.label, "Nov");
    assert.equal(row?.fullLabel, "November 2026");
    assert.equal(row?.income, 1250.5);
    assert.equal(row?.expenses, -74.01);
    assert.equal(row?.cashBalance, 16498.5);
    assert.equal(row?.raw.income, "1250.50");
  });
});

describe("hasActivity", () => {
  test("is false when every month is zero", () => {
    assert.equal(hasActivity([month("2026-11"), month("2026-12")]), false);
  });

  test("is true when any month moved", () => {
    assert.equal(
      hasActivity([month("2026-11"), month("2026-12", { cashOut: "1.00" })]),
      true,
    );
  });
});

describe("compactAmount", () => {
  test("in full under a thousand, then K and M with one decimal", () => {
    assert.equal(compactAmount(0), "0");
    assert.equal(compactAmount(950), "950");
    assert.equal(compactAmount(1000), "1K");
    assert.equal(compactAmount(1250), "1.3K");
    assert.equal(compactAmount(12_900), "12.9K");
    assert.equal(compactAmount(4_200_000), "4.2M");
  });

  test("keeps the sign and rolls 999,999 up to 1M", () => {
    assert.equal(compactAmount(-1500), "-1.5K");
    assert.equal(compactAmount(999_999), "1M");
  });
});

describe("monthOnMonth", () => {
  test("compares the last month with the one before", () => {
    const result = monthOnMonth(
      [
        month("2026-10", { income: "50.00" }),
        month("2026-11", { income: "200.00" }),
        month("2026-12", { income: "250.00" }),
      ],
      "income",
    );
    assert.deepEqual(result, {
      current: "250.00",
      previous: "200.00",
      change: 25,
    });
  });

  test("has no change when the previous month was zero", () => {
    const result = monthOnMonth(
      [month("2026-11"), month("2026-12", { income: "10.00" })],
      "income",
    );
    assert.equal(result.change, null);
  });

  test("measures against the size of a negative previous month", () => {
    // From a loss of 100 to a profit of 50: up by 150% of 100.
    const result = monthOnMonth(
      [
        month("2026-11", { netProfit: "-100.00" }),
        month("2026-12", { netProfit: "50.00" }),
      ],
      "netProfit",
    );
    assert.equal(result.change, 150);
  });

  test("copes with fewer than two months", () => {
    assert.deepEqual(monthOnMonth([], "income"), {
      current: "0.00",
      previous: "0.00",
      change: null,
    });
  });
});

describe("changeTone and formatChange", () => {
  test("up is good for income and bad for expenses", () => {
    assert.equal(changeTone(12, "up-good"), "good");
    assert.equal(changeTone(12, "up-bad"), "bad");
    assert.equal(changeTone(-3, "up-good"), "bad");
    assert.equal(changeTone(-3, "up-bad"), "good");
  });

  test("no change, or none to measure, is flat", () => {
    assert.equal(changeTone(0, "up-good"), "flat");
    assert.equal(changeTone(null, "up-bad"), "flat");
  });

  test("a signed percentage with one decimal", () => {
    assert.equal(formatChange(12.345), "+12.3%");
    assert.equal(formatChange(-5), "−5.0%");
    assert.equal(formatChange(0), "0.0%");
    assert.equal(formatChange(null), "—");
  });
});

describe("ageingSegments", () => {
  test("lists the open buckets oldest last, with shares that add up to 100", () => {
    const segments = ageingSegments({
      "0-30": "100.00",
      "31-60": "0.00",
      "61-90": "100.00",
      "90+": "100.00",
    });
    assert.deepEqual(
      segments.map((s) => [s.bucket, s.label, s.amount, s.share]),
      [
        ["0-30", "0–30 days", "100.00", 34],
        ["61-90", "61–90 days", "100.00", 33],
        ["90+", "Over 90 days", "100.00", 33],
      ],
    );
  });

  test("is empty when nothing is open", () => {
    assert.deepEqual(
      ageingSegments({
        "0-30": "0.00",
        "31-60": "0.00",
        "61-90": "0.00",
        "90+": "0.00",
      }),
      [],
    );
  });
});
