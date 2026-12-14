import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { balanceLabel, ledgerSearch, readLedgerSearch } from "./ledger.ts";

describe("balanceLabel", () => {
  it("shows the amount with its side", () => {
    assert.equal(balanceLabel({ amount: "566.83", side: "Dr" }), "566.83 Dr");
    assert.equal(
      balanceLabel({ amount: "1250000.5", side: "Cr" }),
      "1,250,000.50 Cr",
    );
  });

  it("shows a zero balance without a side", () => {
    assert.equal(balanceLabel({ amount: "0.00", side: null }), "0.00");
  });
});

describe("readLedgerSearch", () => {
  const read = (query: string) => readLedgerSearch(new URLSearchParams(query));

  it("reads what's in the address", () => {
    assert.deepEqual(read("id=abc&from=2026-01-01&to=2026-12-31&page=3"), {
      id: "abc",
      from: "2026-01-01",
      to: "2026-12-31",
      page: 3,
    });
  });

  it("starts empty on page 1", () => {
    assert.deepEqual(read(""), { id: null, from: null, to: null, page: 1 });
  });

  it("drops dates that aren't real calendar dates", () => {
    const search = read("from=2026-02-30&to=yesterday");
    assert.equal(search.from, null);
    assert.equal(search.to, null);
  });

  it("drops a range that ends before it starts", () => {
    const search = read("from=2026-12-20&to=2026-12-01");
    assert.equal(search.from, "2026-12-20");
    assert.equal(search.to, null);
  });

  it("falls back to page 1 for anything but a whole page number", () => {
    for (const page of ["0", "-2", "1.5", "abc", "9999999999999999"]) {
      assert.equal(read(`page=${page}`).page, 1, page);
    }
  });
});

describe("ledgerSearch", () => {
  it("writes only what's set, and page only past the first", () => {
    assert.equal(
      ledgerSearch({ id: "abc", from: null, to: "2026-12-31", page: 1 }),
      "id=abc&to=2026-12-31",
    );
    assert.equal(
      ledgerSearch({ id: "abc", from: "2026-01-01", to: null, page: 2 }),
      "id=abc&from=2026-01-01&page=2",
    );
  });

  it("reads back what it writes", () => {
    const search = {
      id: "abc",
      from: "2026-01-01",
      to: "2026-06-30",
      page: 4,
    };
    assert.deepEqual(
      readLedgerSearch(new URLSearchParams(ledgerSearch(search))),
      search,
    );
  });
});
