import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  branchAmount,
  EMPTY_REPORT_SEARCH,
  readReportSearch,
  reportSearch,
  toReportParams,
} from "./reports.ts";

const read = (query: string) => readReportSearch(new URLSearchParams(query));

describe("readReportSearch", () => {
  it("reads every filter", () => {
    assert.deepEqual(
      read(
        "from=2026-01-01&to=2026-12-31&asOf=2026-06-30&scope=company&party=supplier&type=SI,RV&page=3",
      ),
      {
        from: "2026-01-01",
        to: "2026-12-31",
        asOf: "2026-06-30",
        scope: "company",
        partyType: "supplier",
        types: ["SI", "RV"],
        page: 3,
      },
    );
  });

  it("defaults to this branch, customers, everything", () => {
    assert.deepEqual(read(""), EMPTY_REPORT_SEARCH);
  });

  it("drops what the server would refuse", () => {
    const search = read(
      "from=2026-12-31&to=2026-01-01&asOf=31-12-2026&scope=world&party=x&type=SI,XX,SI&page=0",
    );
    assert.equal(search.from, "2026-12-31");
    assert.equal(search.to, null);
    assert.equal(search.asOf, null);
    assert.equal(search.scope, "branch");
    assert.equal(search.partyType, "customer");
    assert.deepEqual(search.types, ["SI"]);
    assert.equal(search.page, 1);
  });
});

describe("reportSearch", () => {
  it("writes only what isn't a default, and round-trips", () => {
    const search = read("to=2026-12-31&scope=company&party=supplier");
    const written = reportSearch(search);
    assert.equal(written, "to=2026-12-31&scope=company&party=supplier");
    assert.deepEqual(read(written), search);
    assert.equal(reportSearch(EMPTY_REPORT_SEARCH), "");
  });
});

describe("toReportParams", () => {
  const search = read(
    "from=2026-01-01&to=2026-12-31&asOf=2026-06-30&scope=company&party=supplier&type=SI&page=2",
  );

  it("sends a period to the period reports", () => {
    for (const kind of ["trial-balance", "profit-and-loss", "vat"] as const) {
      assert.deepEqual(toReportParams(kind, search), {
        scope: "company",
        from: "2026-01-01",
        to: "2026-12-31",
      });
    }
  });

  it("sends a date to the balance sheet, and the party type to ageing", () => {
    assert.deepEqual(toReportParams("balance-sheet", search), {
      scope: "company",
      asOf: "2026-06-30",
    });
    assert.deepEqual(toReportParams("party-ageing", search), {
      scope: "company",
      asOf: "2026-06-30",
      partyType: "supplier",
    });
  });

  it("pages the day book and filters its types", () => {
    assert.deepEqual(toReportParams("day-book", search, 20), {
      scope: "company",
      from: "2026-01-01",
      to: "2026-12-31",
      type: "SI",
      page: 2,
      limit: 20,
    });
  });

  it("leaves out unset dates and the default scope", () => {
    assert.deepEqual(toReportParams("balance-sheet", EMPTY_REPORT_SEARCH), {});
    assert.deepEqual(toReportParams("day-book", EMPTY_REPORT_SEARCH, 20), {
      page: 1,
      limit: 20,
    });
  });
});

describe("branchAmount", () => {
  const byBranch = [
    { branchId: "a", branchCode: "AUH", amount: "12.00" },
    { branchId: "d", branchCode: "DXB", amount: "-3.50" },
  ];

  it("finds a branch's figure", () => {
    assert.equal(branchAmount(byBranch, "d"), "-3.50");
  });

  it("is zero for a branch with nothing", () => {
    assert.equal(branchAmount(byBranch, "x"), "0.00");
    assert.equal(branchAmount(undefined, "a"), "0.00");
  });
});
