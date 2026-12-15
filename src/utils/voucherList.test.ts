import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EMPTY_LIST_SEARCH,
  readVoucherListSearch,
  toListParams,
  voucherListSearch,
} from "./voucherList.ts";

const read = (query: string) =>
  readVoucherListSearch(new URLSearchParams(query));

describe("readVoucherListSearch", () => {
  it("starts with nothing filtered, newest first", () => {
    assert.deepEqual(read(""), EMPTY_LIST_SEARCH);
    assert.equal(EMPTY_LIST_SEARCH.sortBy, "date");
    assert.equal(EMPTY_LIST_SEARCH.order, "desc");
  });

  it("reads every filter", () => {
    assert.deepEqual(
      read(
        "q=noor&type=SI,RV&status=posted&payment=unpaid&party=p1&user=u1" +
          "&from=2026-12-01&to=2026-12-31&min=100&max=2000.5&sort=total&order=asc&page=2" +
          "&approval=1",
      ),
      {
        search: "noor",
        types: ["SI", "RV"],
        statuses: ["posted"],
        paymentStatus: "unpaid",
        partyId: "p1",
        createdBy: "u1",
        dateFrom: "2026-12-01",
        dateTo: "2026-12-31",
        amountMin: "100",
        amountMax: "2000.5",
        sortBy: "total",
        order: "asc",
        page: 2,
        awaitingApproval: true,
      },
    );
  });

  it("drops what the server would refuse", () => {
    const search = read(
      "type=SI,XX&status=posted,gone&payment=late&from=2026-02-30" +
        "&min=abc&max=-5&sort=party&order=up&page=0",
    );
    assert.deepEqual(search.types, ["SI"]);
    assert.deepEqual(search.statuses, ["posted"]);
    assert.equal(search.paymentStatus, null);
    assert.equal(search.dateFrom, null);
    assert.equal(search.amountMin, null);
    assert.equal(search.amountMax, null);
    assert.equal(search.sortBy, "date");
    assert.equal(search.order, "desc");
    assert.equal(search.page, 1);
  });

  it("drops an end before the start, for dates and amounts", () => {
    const search = read("from=2026-12-20&to=2026-12-01&min=500&max=100");
    assert.equal(search.dateTo, null);
    assert.equal(search.amountMax, null);
    assert.equal(search.amountMin, "500");
  });

  it("keeps each type and status once", () => {
    assert.deepEqual(read("type=SI,SI,PI").types, ["SI", "PI"]);
  });
});

describe("voucherListSearch", () => {
  it("writes only what differs from the defaults", () => {
    assert.equal(voucherListSearch(EMPTY_LIST_SEARCH), "");
    assert.equal(
      voucherListSearch({
        ...EMPTY_LIST_SEARCH,
        search: "noor",
        types: ["SI", "RV"],
        page: 3,
      }),
      "q=noor&type=SI%2CRV&page=3",
    );
  });

  it("reads back what it writes", () => {
    const search = {
      ...EMPTY_LIST_SEARCH,
      search: "al noor",
      statuses: ["draft" as const, "cancelled" as const],
      dateFrom: "2026-01-01",
      amountMax: "99.99",
      sortBy: "number" as const,
      order: "asc" as const,
      page: 2,
    };
    assert.deepEqual(read(voucherListSearch(search)), search);
  });
});

describe("toListParams", () => {
  it("sends the API's names, lists comma-separated, amounts cleaned", () => {
    assert.deepEqual(
      toListParams(
        {
          ...EMPTY_LIST_SEARCH,
          search: "  noor ",
          types: ["SI", "CN"],
          statuses: ["posted"],
          amountMin: "1,000",
          page: 2,
        },
        20,
      ),
      {
        page: 2,
        limit: 20,
        sortBy: "date",
        order: "desc",
        search: "noor",
        type: "SI,CN",
        status: "posted",
        amountMin: "1000",
      },
    );
  });

  it("limits to the page's own type when it has one", () => {
    const params = toListParams(
      { ...EMPTY_LIST_SEARCH, types: ["PI"] },
      20,
      "SI",
    );
    assert.equal(params.type, "SI");
  });
});

describe("awaiting approval (maker–checker)", () => {
  it("is off unless the address says approval=1", () => {
    assert.equal(read("").awaitingApproval, false);
    assert.equal(read("approval=yes").awaitingApproval, false);
    assert.equal(read("approval=1").awaitingApproval, true);
  });

  it("writes approval=1 and asks the API for the drafts I may post", () => {
    const search = { ...EMPTY_LIST_SEARCH, awaitingApproval: true };
    assert.equal(voucherListSearch(search), "approval=1");
    assert.equal(toListParams(search, 20).awaitingApproval, true);
    assert.equal(
      "awaitingApproval" in toListParams(EMPTY_LIST_SEARCH, 20),
      false,
    );
  });
});
